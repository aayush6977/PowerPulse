import type { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import type mongoose from 'mongoose';
import { env } from '../config/env.js';
import { User } from '../models/User.js';
import { AppError } from '../utils/errors.js';

export const AUTH_COOKIE_NAME = 'powerpulse_token';

export interface AuthenticatedUser {
  id: string;
  objectId: mongoose.Types.ObjectId;
  name: string;
  email: string;
  createdAt: string;
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthenticatedUser;
    }
  }
}

interface TokenPayload {
  sub?: string;
}

export function signAuthToken(userId: string): string {
  return jwt.sign({ sub: userId }, env.jwtSecret, {
    expiresIn: env.jwtExpiresIn as jwt.SignOptions['expiresIn'],
  });
}

export function setAuthCookie(res: Response, token: string): void {
  res.cookie(AUTH_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: env.cookieSecure,
    path: '/',
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });
}

export function clearAuthCookie(res: Response): void {
  res.clearCookie(AUTH_COOKIE_NAME, {
    httpOnly: true,
    sameSite: 'lax',
    secure: env.cookieSecure,
    path: '/',
  });
}

function extractToken(req: Request): string | null {
  const cookieToken = req.cookies?.[AUTH_COOKIE_NAME];
  if (typeof cookieToken === 'string' && cookieToken.length > 0) {
    return cookieToken;
  }
  const authHeader = req.headers.authorization;
  if (authHeader?.startsWith('Bearer ')) {
    const bearer = authHeader.slice(7).trim();
    if (bearer.length > 0) return bearer;
  }
  return null;
}

export async function requireAuth(
  req: Request,
  _res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const token = extractToken(req);
    if (!token) {
      next(new AppError(401, 'UNAUTHORIZED', 'Authentication is required.'));
      return;
    }

    let payload: TokenPayload;
    try {
      payload = jwt.verify(token, env.jwtSecret) as TokenPayload;
    } catch {
      next(new AppError(401, 'INVALID_TOKEN', 'Your session has expired or is invalid.'));
      return;
    }

    if (!payload.sub) {
      next(new AppError(401, 'INVALID_TOKEN', 'Invalid authentication token.'));
      return;
    }

    const user = await User.findById(payload.sub);
    if (!user) {
      next(new AppError(401, 'UNAUTHORIZED', 'Account no longer exists.'));
      return;
    }

    req.user = {
      id: user._id.toString(),
      objectId: user._id,
      name: user.name,
      email: user.email,
      createdAt: user.createdAt.toISOString(),
    };
    next();
  } catch (error) {
    next(error);
  }
}
