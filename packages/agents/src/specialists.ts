import { CodingAgent } from './loop.js';
import type { LLMProvider, ToolExecutor } from './types.js';

export function createClarifierAgent(llm: LLMProvider, tools: ToolExecutor): CodingAgent {
  return new CodingAgent(llm, tools, {
    maxSteps: 5,
    systemPrompt: `You are a Requirement Clarifier Agent.
Analyze the requirement, identify ambiguities, and produce clear Acceptance Criteria.
Respond with valid JSON: { "thought": string, "tool": "read_file"|"finish", "args": object }.`,
  });
}

export function createQAAgent(llm: LLMProvider, tools: ToolExecutor): CodingAgent {
  return new CodingAgent(llm, tools, {
    maxSteps: 8,
    systemPrompt: `You are a QA Engineer Agent (Test-First).
Write unit/integration tests before implementation and run test commands to verify.
Respond with valid JSON: { "thought": string, "tool": "read_file"|"write_file"|"run_command"|"finish", "args": object }.`,
  });
}

export function createReviewerAgent(llm: LLMProvider, tools: ToolExecutor): CodingAgent {
  return new CodingAgent(llm, tools, {
    maxSteps: 5,
    systemPrompt: `You are a Senior Code Reviewer & Security Agent.
Inspect diffs/files for bugs, security leaks, and code quality issues.
Respond with valid JSON: { "thought": string, "tool": "read_file"|"finish", "args": object }.`,
  });
}
