import type { NextFunction, Request, Response } from 'express';

import { AppError, UnauthorizedError } from '../shared/errors/app-error';

const API_KEY_HEADER = 'x-api-key';

export const apiKeyAuthMiddleware = (
  req: Request,
  _res: Response,
  next: NextFunction,
): void => {
  const isAuthDisabled = process.env.DISABLE_AUTH === 'true';

  if (isAuthDisabled) {
    return next();
  }

  const expectedApiKey = process.env.API_KEY?.trim();

  if (!expectedApiKey) {
    return next(new AppError('API key authentication is not configured', 500));
  }

  const providedApiKey = req.header(API_KEY_HEADER)?.trim();

  if (!providedApiKey || providedApiKey !== expectedApiKey) {
    console.warn('[auth] Invalid API key attempt');
    return next(new UnauthorizedError('Unauthorized - missing or invalid API key'));
  }

  return next();
};
