import express from 'express';
import pino from 'pino';
import { approvalsRouter } from './routes/approvals.js';
import { authRouter } from './routes/auth.js';
import { deploymentsRouter } from './routes/deployments.js';
import { tasksRouter } from './routes/tasks.js';

const logger = pino({ level: process.env.LOG_LEVEL ?? 'info' });
const app = express();
const port = Number(process.env.PORT ?? 4000);

app.use(express.json());
app.use((req, res, next) => {
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Headers', 'Content-Type, Authorization, x-organization-id, x-user-id');
  res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  if (req.method === 'OPTIONS') {
    res.sendStatus(204);
    return;
  }
  next();
});

app.get('/health', (_req, res) => {
  res.json({ status: 'ok', service: 'devmind-api', timestamp: new Date().toISOString() });
});

app.use('/v1/auth', authRouter);
app.use('/v1/tasks', tasksRouter);
app.use('/v1/approvals', approvalsRouter);
app.use('/v1', deploymentsRouter);

app.listen(port, () => {
  logger.info({ port }, 'DevMind AI API listening');
});
