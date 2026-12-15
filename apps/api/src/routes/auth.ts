import { createHmac, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import { Router, type Request, type Response } from 'express';
import { prisma } from '@devmind/database';
import { z } from 'zod';

export const authRouter = Router();

const JWT_SECRET = process.env.JWT_SECRET ?? 'change-me-in-production';

const RegisterSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
  orgName: z.string().min(2).max(100),
});

const LoginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
});

function hashPassword(password: string): string {
  const salt = randomBytes(16).toString('hex');
  const hash = scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

function verifyPassword(password: string, stored: string): boolean {
  const [salt, hash] = stored.split(':');
  if (!salt || !hash) return false;
  const derived = scryptSync(password, salt, 64);
  return timingSafeEqual(derived, Buffer.from(hash, 'hex'));
}

function signToken(payload: { userId: string; organizationId: string }): string {
  const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
  const body = Buffer.from(JSON.stringify({ ...payload, iat: Date.now() })).toString('base64url');
  const sig = createHmac('sha256', JWT_SECRET).update(`${header}.${body}`).digest('base64url');
  return `${header}.${body}.${sig}`;
}

authRouter.post('/register', async (req: Request, res: Response) => {
  const parsed = RegisterSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'Invalid input', details: parsed.error.issues } });
    return;
  }

  const { email, password, orgName } = parsed.data;
  const slug = `${orgName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${Date.now()}`;

  try {
    const user = await prisma.$transaction(async (tx) => {
      const org = await tx.organization.create({ data: { name: orgName, slug } });
      const role = await tx.role.create({ data: { organizationId: org.id, name: 'admin', permissions: ['*'] } });
      return tx.user.create({
        data: { email, passwordHash: hashPassword(password), organizationId: org.id, roleId: role.id },
      });
    });

    const token = signToken({ userId: user.id, organizationId: user.organizationId });
    res.status(201).json({ token, user: { id: user.id, email: user.email, organizationId: user.organizationId } });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Registration failed';
    res.status(400).json({ error: { code: 'REGISTER_FAILED', message } });
  }
});

authRouter.post('/login', async (req: Request, res: Response) => {
  const parsed = LoginSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'Invalid input', details: parsed.error.issues } });
    return;
  }

  const { email, password } = parsed.data;
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user || !verifyPassword(password, user.passwordHash)) {
    res.status(401).json({ error: { code: 'UNAUTHORIZED', message: 'Invalid email or password' } });
    return;
  }

  const token = signToken({ userId: user.id, organizationId: user.organizationId });
  res.json({ token, user: { id: user.id, email: user.email, organizationId: user.organizationId } });
});
