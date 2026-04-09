import type { NextFunction, Request, Response } from 'express';

export const errorMiddleware = (
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction,
): void => {
  console.error('[app] Unhandled error:', err);

  res.status(500).json({
    message: 'Internal server error',
  });
};
