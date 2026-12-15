import { z } from 'zod';

export const CreateProjectSchema = z.object({
  name: z.string().min(1).max(100),
  autonomyLevel: z.number().int().min(0).max(2).default(1),
  costLimitUsd: z.number().positive().max(100).default(2.0),
});

export const CreateTaskSchema = z.object({
  projectId: z.string().uuid(),
  title: z.string().min(1).max(200),
  requirement: z.string().min(10),
});

export const ApprovalDecisionSchema = z.object({
  decision: z.enum(['approved', 'rejected']),
  comment: z.string().optional(),
});

export const AgentActionSchema = z.object({
  thought: z.string(),
  tool: z.enum(['read_file', 'write_file', 'run_command', 'finish']),
  args: z.record(z.unknown()),
});

export type CreateProjectInput = z.infer<typeof CreateProjectSchema>;
export type CreateTaskInput = z.infer<typeof CreateTaskSchema>;
export type ApprovalDecisionInput = z.infer<typeof ApprovalDecisionSchema>;
export type AgentAction = z.infer<typeof AgentActionSchema>;
