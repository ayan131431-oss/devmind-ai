import type { AgentAction } from '@devmind/shared';

export interface ChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export interface LLMProvider {
  generateAction(messages: ChatMessage[]): Promise<AgentAction>;
}

export interface ToolExecutor {
  execute(tool: AgentAction['tool'], args: Record<string, unknown>): Promise<string>;
}

export interface AgentConfig {
  maxSteps: number;
  maxRetries: number;
  timeoutMs: number;
  systemPrompt?: string;
}

export interface AgentStepLog {
  step: number;
  action: AgentAction;
  observation: string;
}

export interface AgentResult {
  success: boolean;
  steps: AgentStepLog[];
  finalMessage: string;
  error?: string;
}
