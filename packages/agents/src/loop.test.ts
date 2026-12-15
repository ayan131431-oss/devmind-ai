import assert from 'node:assert/strict';
import test from 'node:test';
import { CodingAgent } from './loop.js';
import type { ChatMessage, LLMProvider, ToolExecutor } from './types.js';
import type { AgentAction } from '@devmind/shared';

test('CodingAgent completes task using tool calls and finish', async () => {
  let turn = 0;
  const mockLlm: LLMProvider = {
    async generateAction(_messages: ChatMessage[]): Promise<AgentAction> {
      turn += 1;
      if (turn === 1) {
        return {
          thought: 'Write hello.ts',
          tool: 'write_file',
          args: { path: 'hello.ts', content: 'export const x = 1;' },
        };
      }
      return {
        thought: 'Task complete',
        tool: 'finish',
        args: { message: 'Created hello.ts' },
      };
    },
  };

  const written: Record<string, string> = {};
  const mockTools: ToolExecutor = {
    async execute(tool, args) {
      if (tool === 'write_file') {
        written[String(args.path)] = String(args.content);
        return 'ok';
      }
      return '';
    },
  };

  const agent = new CodingAgent(mockLlm, mockTools, { maxSteps: 5 });
  const result = await agent.run('Create hello.ts');

  assert.equal(result.success, true);
  assert.equal(result.steps.length, 2);
  assert.equal(written['hello.ts'], 'export const x = 1;');
  assert.equal(result.finalMessage, 'Created hello.ts');
});

test('CodingAgent stops when maxRetries is exceeded', async () => {
  const failingLlm: LLMProvider = {
    async generateAction(): Promise<AgentAction> {
      throw new Error('LLM failure');
    },
  };
  const noopTools: ToolExecutor = {
    async execute() {
      return '';
    },
  };

  const agent = new CodingAgent(failingLlm, noopTools, { maxRetries: 2, maxSteps: 10 });
  const result = await agent.run('Will fail');

  assert.equal(result.success, false);
  assert.equal(result.error, 'LLM failure');
});
