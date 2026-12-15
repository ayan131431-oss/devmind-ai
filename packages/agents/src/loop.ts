import { AgentActionSchema } from '@devmind/shared';
import type {
  AgentConfig,
  AgentResult,
  AgentStepLog,
  ChatMessage,
  LLMProvider,
  ToolExecutor,
} from './types.js';

const DEFAULT_SYSTEM_PROMPT = `You are a Senior Software Engineer AI Agent.
Follow the loop: Plan -> Call Tool -> Observe -> Repeat until done.
Always respond with valid JSON matching: { "thought": string, "tool": "read_file"|"write_file"|"run_command"|"finish", "args": object }.`;

/**
 * Bounded single coding agent executing Task -> Plan -> Tool -> Observe.
 */
export class CodingAgent {
  private readonly config: AgentConfig;

  constructor(
    private readonly llm: LLMProvider,
    private readonly tools: ToolExecutor,
    config?: Partial<AgentConfig>,
  ) {
    this.config = {
      maxSteps: config?.maxSteps ?? 10,
      maxRetries: config?.maxRetries ?? 3,
      timeoutMs: config?.timeoutMs ?? 120_000,
      systemPrompt: config?.systemPrompt ?? DEFAULT_SYSTEM_PROMPT,
    };
  }

  async run(task: string): Promise<AgentResult> {
    const startTime = Date.now();
    const steps: AgentStepLog[] = [];
    const messages: ChatMessage[] = [
      { role: 'system', content: this.config.systemPrompt! },
      { role: 'user', content: task },
    ];

    let retries = 0;

    for (let step = 1; step <= this.config.maxSteps; step++) {
      if (Date.now() - startTime > this.config.timeoutMs) {
        return {
          success: false,
          steps,
          finalMessage: 'Agent stopped: timeout exceeded.',
          error: 'TIMEOUT_EXCEEDED',
        };
      }

      try {
        const rawAction = await this.llm.generateAction(messages);
        const action = AgentActionSchema.parse(rawAction);

        if (action.tool === 'finish') {
          const summary = String(action.args.message ?? action.thought);
          steps.push({ step, action, observation: 'Finished' });
          return { success: true, steps, finalMessage: summary };
        }

        const observation = await this.tools.execute(action.tool, action.args);
        steps.push({ step, action, observation });

        messages.push({ role: 'assistant', content: JSON.stringify(action) });
        messages.push({ role: 'user', content: `Observation:\n${observation}` });
        retries = 0;
      } catch (err) {
        retries += 1;
        const message = err instanceof Error ? err.message : String(err);

        if (retries > this.config.maxRetries) {
          return {
            success: false,
            steps,
            finalMessage: 'Agent stopped: max retries exceeded.',
            error: message,
          };
        }

        messages.push({
          role: 'user',
          content: `Error occurred: ${message}. Please fix and try again.`,
        });
      }
    }

    return {
      success: false,
      steps,
      finalMessage: 'Agent stopped: max steps reached.',
      error: 'MAX_STEPS_REACHED',
    };
  }
}
