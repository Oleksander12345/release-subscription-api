import express, { type Request, type Response } from 'express';

import { env } from './config/env';
import { errorMiddleware } from './middleware/error.middleware';
import { apiRouter } from './routes';

const app = express();

app.use(express.json());
app.use(apiRouter);

app.get('/', (req, res) => {
  res.send("All okay")
})

app.get('/health', (_req: Request, res: Response) => {
  res.status(200).json({
    status: 'ok',
    environment: env.NODE_ENV,
  });
});

app.use((_req: Request, res: Response) => {
  res.status(404).json({
    message: 'Route not found',
  });
});

app.use(errorMiddleware);

export default app;
