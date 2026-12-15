import { CodingAgent, type LLMProvider, type ToolExecutor } from '@devmind/agents';
import { prisma } from '@devmind/database';

/**
 * Durable workflow orchestrator backed by PostgreSQL state.
 */
export class WorkflowOrchestrator {
  async runWorkflow(
    workflowId: string,
    llm: LLMProvider,
    tools: ToolExecutor,
  ): Promise<{ status: string; currentState: string }> {
    const workflow = await prisma.workflow.findUnique({
      where: { id: workflowId },
      include: { task: true },
    });

    if (!workflow) {
      throw new Error(`Workflow not found: ${workflowId}`);
    }

    await prisma.workflow.update({
      where: { id: workflowId },
      data: { currentState: 'CODE', status: 'running' },
    });

    const agent = new CodingAgent(llm, tools);
    const result = await agent.run(workflow.task.requirement);

    for (const step of result.steps) {
      await prisma.agentStep.create({
        data: {
          workflowId,
          agentRole: 'coder',
          input: { step: step.step },
          output: step.action as object,
          toolCalls: { tool: step.action.tool, observation: step.observation },
          status: 'completed',
        },
      });

      const inputTokens = Math.ceil(JSON.stringify(step.action).length / 4);
      const outputTokens = Math.ceil(step.observation.length / 4);
      const costUsd = (inputTokens * 0.000001) + (outputTokens * 0.000002);

      await prisma.modelUsage.create({
        data: {
          workflowId,
          provider: 'router',
          model: 'default',
          inputTokens,
          outputTokens,
          costUsd,
        },
      });
    }

    if (!result.success) {
      await prisma.workflow.update({
        where: { id: workflowId },
        data: { status: 'failed' },
      });
      return { status: 'failed', currentState: 'CODE' };
    }

    await prisma.$transaction(async (tx) => {
      await tx.approval.create({
        data: {
          workflowId,
          organizationId: workflow.organizationId,
          type: 'merge',
          riskScore: 'low',
          explanation: result.finalMessage,
          status: 'pending',
        },
      });

      await tx.workflow.update({
        where: { id: workflowId },
        data: { currentState: 'APPROVAL', status: 'paused' },
      });
    });

    return { status: 'paused', currentState: 'APPROVAL' };
  }
}
