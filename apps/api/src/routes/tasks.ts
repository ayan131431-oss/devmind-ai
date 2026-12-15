import { Router, type Request, type Response } from 'express';
import { LocalToolExecutor, type LLMProvider } from '@devmind/agents';
import { ClaudeProvider, FallbackRouter, GeminiProvider, OpenAIProvider } from '@devmind/ai-providers';
import { prisma } from '@devmind/database';
import { WorkflowOrchestrator } from '@devmind/orchestrator';
import { CreateTaskSchema } from '@devmind/shared';

export const tasksRouter = Router();
const orchestrator = new WorkflowOrchestrator();

function createRouterFromEnv(): FallbackRouter | null {
  const providers: LLMProvider[] = [];
  if (process.env.OPENAI_API_KEY) providers.push(new OpenAIProvider(process.env.OPENAI_API_KEY));
  if (process.env.ANTHROPIC_API_KEY) providers.push(new ClaudeProvider(process.env.ANTHROPIC_API_KEY));
  if (process.env.GEMINI_API_KEY) providers.push(new GeminiProvider(process.env.GEMINI_API_KEY));
  return providers.length > 0 ? new FallbackRouter(providers) : null;
}

tasksRouter.post('/', async (req: Request, res: Response) => {
  const orgId = req.header('x-organization-id');
  if (!orgId) {
    res.status(401).json({ error: { code: 'UNAUTHORIZED', message: 'Missing x-organization-id header' } });
    return;
  }

  const parsed = CreateTaskSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      error: { code: 'VALIDATION_ERROR', message: 'Invalid input payload', details: parsed.error.issues },
    });
    return;
  }

  const { projectId, title, requirement } = parsed.data;

  const result = await prisma.$transaction(async (tx) => {
    const task = await tx.task.create({
      data: { organizationId: orgId, projectId, title, requirement, status: 'running' },
    });
    const workflow = await tx.workflow.create({
      data: { taskId: task.id, organizationId: orgId, currentState: 'PLAN', status: 'running' },
    });
    return { task, workflow };
  });

  const router = createRouterFromEnv();
  if (router) {
    const tools = new LocalToolExecutor(process.cwd());
    void orchestrator.runWorkflow(result.workflow.id, router, tools).catch((err) => {
      console.error('Workflow execution failed:', err);
    });
  }

  res.status(201).json({
    taskId: result.task.id,
    workflowId: result.workflow.id,
    status: result.task.status,
    currentState: result.workflow.currentState,
  });
});

tasksRouter.get('/:id', async (req: Request, res: Response) => {
  const orgId = req.header('x-organization-id');
  if (!orgId) {
    res.status(401).json({ error: { code: 'UNAUTHORIZED', message: 'Missing x-organization-id header' } });
    return;
  }

  const task = await prisma.task.findFirst({
    where: { id: String(req.params.id), organizationId: orgId },
    include: { acceptanceCriteria: true, workflows: true },
  });

  if (!task) {
    res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Task not found' } });
    return;
  }

  res.json(task);
});

tasksRouter.get('/:id/usage', async (req: Request, res: Response) => {
  const orgId = req.header('x-organization-id');
  if (!orgId) {
    res.status(401).json({ error: { code: 'UNAUTHORIZED', message: 'Missing x-organization-id header' } });
    return;
  }

  const usages = await prisma.modelUsage.findMany({
    where: { workflow: { taskId: String(req.params.id), organizationId: orgId } },
    orderBy: { createdAt: 'asc' },
  });

  res.json({ usages });
});
