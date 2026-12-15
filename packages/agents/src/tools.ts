import { exec } from 'node:child_process';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { promisify } from 'node:util';
import type { AgentAction } from '@devmind/shared';
import type { ToolExecutor } from './types.js';

const execAsync = promisify(exec);

const BLOCKED_PATTERNS = [
  /rm\s+-rf/i,
  /git\s+push\s+--force/i,
  /drop\s+table/i,
  /format\s+[a-z]:/i,
];

/**
 * Workspace-confined tool executor for Phase 1 local testing.
 */
export class LocalToolExecutor implements ToolExecutor {
  constructor(private readonly workspaceRoot: string) {}

  private resolveSafePath(relativePath: string): string {
    const resolved = path.resolve(this.workspaceRoot, relativePath);
    const root = path.resolve(this.workspaceRoot);
    if (!resolved.startsWith(root)) {
      throw new Error(`Access denied outside workspace: ${relativePath}`);
    }
    return resolved;
  }

  async execute(tool: AgentAction['tool'], args: Record<string, unknown>): Promise<string> {
    if (tool === 'read_file') {
      const target = this.resolveSafePath(String(args.path ?? ''));
      return await readFile(target, 'utf8');
    }

    if (tool === 'write_file') {
      const target = this.resolveSafePath(String(args.path ?? ''));
      const content = String(args.content ?? '');
      await mkdir(path.dirname(target), { recursive: true });
      await writeFile(target, content, 'utf8');
      return `Wrote ${content.length} bytes to ${args.path}`;
    }

    if (tool === 'run_command') {
      const cmd = String(args.command ?? '');
      if (BLOCKED_PATTERNS.some((pattern) => pattern.test(cmd))) {
        throw new Error(`Blocked dangerous command: ${cmd}`);
      }
      const { stdout, stderr } = await execAsync(cmd, {
        cwd: this.workspaceRoot,
        timeout: 30_000,
      });
      return [stdout, stderr].filter(Boolean).join('\n').trim() || 'Command completed.';
    }

    throw new Error(`Unsupported tool: ${tool}`);
  }
}
