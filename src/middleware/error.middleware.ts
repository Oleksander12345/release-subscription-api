import type { NextFunction, Request, Response } from 'express';

import { AppError } from '../shared/errors/app-error';

export const errorMiddleware = (
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction,
): void => {
  console.error('[app] Unhandled error:', err);

  if (err instanceof AppError) {
    res.status(err.statusCode).json({
      message: err.message,
      statusCode: err.statusCode,
    });

    return;
  }

  res.status(500).json({
    message: 'Internal server error',
    statusCode: 500,
  });
};
