import WebSocket from 'ws';
import { runInSandbox } from './sandbox.js';

const WS_URL = process.env.ORCHESTRATOR_WS_URL ?? 'ws://localhost:4000/ws/runner';
const RUNNER_TOKEN = process.env.RUNNER_TOKEN ?? 'dev-runner-token';
const REPO_PATH = process.env.REPO_PATH ?? process.cwd();

interface JobAssignedPayload {
  type: 'JOB_ASSIGNED';
  jobId: string;
  branch: string;
  command: string;
}

function startRunner() {
  const ws = new WebSocket(`${WS_URL}?token=${encodeURIComponent(RUNNER_TOKEN)}`);

  const heartbeat = setInterval(() => {
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify({ type: 'HEARTBEAT', timestamp: new Date().toISOString() }));
    }
  }, 30_000);

  ws.on('open', () => {
    console.log('Local Runner connected to Orchestrator');
  });

  ws.on('message', async (raw) => {
    const msg = JSON.parse(raw.toString()) as JobAssignedPayload;
    if (msg.type !== 'JOB_ASSIGNED') return;

    const result = await runInSandbox(REPO_PATH, msg.branch, msg.command);
    ws.send(JSON.stringify({ type: 'JOB_RESULT', jobId: msg.jobId, ...result }));
  });

  ws.on('close', () => {
    clearInterval(heartbeat);
    console.log('Local Runner disconnected');
  });
}

startRunner();
