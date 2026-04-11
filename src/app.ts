import express, { type Request, type Response } from 'express';

import { env } from './config/env';
import { apiKeyAuthMiddleware } from './middleware/auth.middleware';
import { errorMiddleware } from './middleware/error.middleware';
import { apiRouter } from './routes';

const app = express();

app.use(express.json());
app.use('/api/v1', apiKeyAuthMiddleware, apiRouter);

app.get('/health', (_req: Request, res: Response) => {
  res.status(200).json({
    status: 'ok',
    environment: env.NODE_ENV,
  });
});

app.use((_req: Request, res: Response) => {
  res.status(404).json({
    message: 'Route not found',
    statusCode: 404,
  });
});

app.use(errorMiddleware);

export default app;
