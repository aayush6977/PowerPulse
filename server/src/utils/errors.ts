import type { NextFunction, Request, Response } from 'express';
import { ZodError } from 'zod';
import type { ApiErrorResponse } from '@powerpulse/shared';

export class AppError extends Error {
  public readonly statusCode: number;
  public readonly code: string;
  public readonly details?: Record<string, string[] | string>;

  constructor(
    statusCode: number,
    code: string,
    message: string,
    details?: Record<string, string[] | string>
  ) {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
  }
}

export function asyncHandler(
  fn: (req: Request, res: Response, next: NextFunction) => Promise<void>
) {
  return (req: Request, res: Response, next: NextFunction): void => {
    void fn(req, res, next).catch(next);
  };
}

export function notFoundHandler(_req: Request, _res: Response, next: NextFunction): void {
  next(new AppError(404, 'NOT_FOUND', 'The requested resource was not found.'));
}

interface MongoLikeError extends Error {
  code?: number;
  name: string;
}

export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction
): void {
  if (err instanceof AppError) {
    const body: ApiErrorResponse = {
      error: {
        code: err.code,
        message: err.message,
        ...(err.details ? { details: err.details } : {}),
      },
    };
    res.status(err.statusCode).json(body);
    return;
  }

  if (err instanceof ZodError) {
    const details: Record<string, string[]> = {};
    for (const issue of err.issues) {
      const key = issue.path.length > 0 ? issue.path.join('.') : 'form';
      const existing = details[key] ?? [];
      existing.push(issue.message);
      details[key] = existing;
    }
    const firstMessage = err.issues[0]?.message ?? 'Validation failed.';
    res.status(400).json({
      error: {
        code: 'VALIDATION_ERROR',
        message: firstMessage,
        details,
      },
    } satisfies ApiErrorResponse);
    return;
  }

  const mongoErr = err as MongoLikeError | null;
  if (mongoErr && typeof mongoErr === 'object') {
    if (mongoErr.code === 11000) {
      res.status(409).json({
        error: {
          code: 'DUPLICATE_RESOURCE',
          message: 'A record with that unique value already exists.',
        },
      } satisfies ApiErrorResponse);
      return;
    }

    if (mongoErr.name === 'CastError') {
      res.status(400).json({
        error: {
          code: 'INVALID_IDENTIFIER',
          message: 'Invalid resource identifier.',
        },
      } satisfies ApiErrorResponse);
      return;
    }

    if (mongoErr.name === 'ValidationError') {
      res.status(400).json({
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Submitted data failed validation.',
        },
      } satisfies ApiErrorResponse);
      return;
    }
  }

  if (process.env.NODE_ENV !== 'test') {
    console.error('[PowerPulse] Unhandled error:', err);
  }

  res.status(500).json({
    error: {
      code: 'INTERNAL_SERVER_ERROR',
      message: 'An unexpected server error occurred.',
    },
  } satisfies ApiErrorResponse);
}
