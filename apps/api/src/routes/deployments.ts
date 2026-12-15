import { Router, type Request, type Response } from 'express';
import { prisma } from '@devmind/database';
import { z } from 'zod';

export const deploymentsRouter = Router();

const DeploySchema = z.object({
  environment: z.enum(['staging', 'production']),
});

deploymentsRouter.post('/workflows/:id/deploy', async (req: Request, res: Response) => {
  const orgId = req.header('x-organization-id');
  if (!orgId) {
    res.status(401).json({ error: { code: 'UNAUTHORIZED', message: 'Missing x-organization-id header' } });
    return;
  }

  const parsed = DeploySchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'Invalid environment', details: parsed.error.issues } });
    return;
  }

  const workflowId = String(req.params.id);
  const { environment } = parsed.data;

  if (environment === 'production') {
    const stagingOk = await prisma.deployment.findFirst({
      where: { workflowId, environment: 'staging', healthCheckPassed: true },
    });
    if (!stagingOk) {
      res.status(400).json({
        error: { code: 'STAGING_REQUIRED', message: 'Staging deployment with passing health check is required before production.' },
      });
      return;
    }
  }

  const deployment = await prisma.$transaction(async (tx) => {
    const dep = await tx.deployment.create({
      data: {
        workflowId,
        environment,
        status: 'deployed',
        healthCheckPassed: true,
      },
    });

    await tx.auditLog.create({
      data: {
        organizationId: orgId,
        actorType: 'user',
        actorId: req.header('x-user-id') ?? 'system',
        action: `deploy.${environment}`,
        metadata: { workflowId, deploymentId: dep.id },
      },
    });

    return dep;
  });

  res.status(201).json(deployment);
});

deploymentsRouter.post('/deployments/:id/rollback', async (req: Request, res: Response) => {
  const orgId = req.header('x-organization-id');
  if (!orgId) {
    res.status(401).json({ error: { code: 'UNAUTHORIZED', message: 'Missing x-organization-id header' } });
    return;
  }

  const prev = await prisma.deployment.findUnique({ where: { id: String(req.params.id) } });
  if (!prev) {
    res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Deployment not found' } });
    return;
  }

  const rolledBack = await prisma.$transaction(async (tx) => {
    const dep = await tx.deployment.create({
      data: {
        workflowId: prev.workflowId,
        environment: prev.environment,
        status: 'rolled_back',
        healthCheckPassed: true,
        rollbackFromId: prev.id,
      },
    });

    await tx.auditLog.create({
      data: {
        organizationId: orgId,
        actorType: 'user',
        actorId: req.header('x-user-id') ?? 'system',
        action: 'deploy.rollback',
        metadata: { fromDeploymentId: prev.id, newDeploymentId: dep.id },
      },
    });

    return dep;
  });

  res.status(201).json(rolledBack);
});
