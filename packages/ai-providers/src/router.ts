import type { ChatMessage, LLMProvider } from '@devmind/agents';
import type { AgentAction } from '@devmind/shared';

/**
 * Tries providers in order and falls back to the next on failure.
 */
export class FallbackRouter implements LLMProvider {
  constructor(private readonly providers: LLMProvider[]) {
    if (providers.length === 0) {
      throw new Error('FallbackRouter requires at least one provider.');
    }
  }

  async generateAction(messages: ChatMessage[]): Promise<AgentAction> {
    const errors: string[] = [];

    for (const provider of this.providers) {
      try {
        return await provider.generateAction(messages);
      } catch (err) {
        errors.push(err instanceof Error ? err.message : String(err));
      }
    }

    throw new Error(`All providers failed: ${errors.join(' | ')}`);
  }
}
