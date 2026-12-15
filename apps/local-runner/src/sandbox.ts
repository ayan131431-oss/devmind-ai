import { exec } from 'node:child_process';
import os from 'node:os';
import path from 'node:path';
import { promisify } from 'node:util';

const execAsync = promisify(exec);

export interface SandboxResult {
  exitCode: number;
  stdout: string;
  stderr: string;
  diff: string;
}

/**
 * Runs a command inside an isolated Git Worktree + hardened Docker container.
 */
export async function runInSandbox(
  repoPath: string,
  branchName: string,
  command: string,
): Promise<SandboxResult> {
  const worktreePath = path.join(os.tmpdir(), `devmind-wt-${Date.now()}`);

  await execAsync(`git worktree add -b "${branchName}" "${worktreePath}"`, {
    cwd: repoPath,
  });

  try {
    const dockerCmd = [
      'docker run --rm',
      '--network none',
      '--memory 512m',
      '--cpus 1',
      `-v "${worktreePath}:/workspace"`,
      '-w /workspace',
      'node:22-alpine',
      `sh -c "${command.replace(/"/g, '\\"')}"`,
    ].join(' ');

    let stdout = '';
    let stderr = '';
    let exitCode = 0;

    try {
      const res = await execAsync(dockerCmd, { timeout: 120_000 });
      stdout = res.stdout;
      stderr = res.stderr;
    } catch (err: unknown) {
      const e = err as { code?: number; stdout?: string; stderr?: string };
      exitCode = e.code ?? 1;
      stdout = e.stdout ?? '';
      stderr = e.stderr ?? String(err);
    }

    const diffRes = await execAsync('git diff', { cwd: worktreePath });
    return { exitCode, stdout, stderr, diff: diffRes.stdout };
  } finally {
    await execAsync(`git worktree remove --force "${worktreePath}"`, {
      cwd: repoPath,
    }).catch(() => undefined);
  }
}
