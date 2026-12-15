import { Router, type Request, type Response } from 'express';
import { prisma } from '@devmind/database';
import { ApprovalDecisionSchema } from '@devmind/shared';

export const approvalsRouter = Router();

approvalsRouter.get('/pending', async (req: Request, res: Response) => {
  const orgId = req.header('x-organization-id');
  if (!orgId) {
    res.status(401).json({ error: { code: 'UNAUTHORIZED', message: 'Missing x-organization-id header' } });
    return;
  }

  try {
    const pending = await prisma.approval.findMany({
      where: { organizationId: orgId, status: 'pending' },
      orderBy: { workflowId: 'asc' },
    });
    res.json({ approvals: pending });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Database unavailable';
    res.status(503).json({
      error: { code: 'DATABASE_UNAVAILABLE', message },
      approvals: [],
    });
  }
});

approvalsRouter.post('/:id/decide', async (req: Request, res: Response) => {
  const orgId = req.header('x-organization-id');
  if (!orgId) {
    res.status(401).json({ error: { code: 'UNAUTHORIZED', message: 'Missing x-organization-id header' } });
    return;
  }

  const parsed = ApprovalDecisionSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      error: { code: 'VALIDATION_ERROR', message: 'Invalid decision payload', details: parsed.error.issues },
    });
    return;
  }

  const { decision, comment } = parsed.data;
  const userId = req.header('x-user-id') ?? 'system';

  const updated = await prisma.$transaction(async (tx) => {
    const approval = await tx.approval.update({
      where: { id: String(req.params.id), organizationId: orgId },
      data: { status: decision, decidedAt: new Date() },
    });

    await tx.auditLog.create({
      data: {
        organizationId: orgId,
        actorType: 'user',
        actorId: userId,
        action: `approval.${decision}`,
        metadata: { approvalId: approval.id, comment: comment ?? null },
      },
    });

    return approval;
  });

  res.json(updated);
});
