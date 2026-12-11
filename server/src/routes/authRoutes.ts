import { Router } from 'express';
import bcrypt from 'bcryptjs';
import rateLimit from 'express-rate-limit';
import { loginSchema, registerSchema, type UserDTO } from '@powerpulse/shared';
import { User } from '../models/User.js';
import {
  clearAuthCookie,
  requireAuth,
  setAuthCookie,
  signAuthToken,
} from '../middleware/auth.js';
import { AppError, asyncHandler } from '../utils/errors.js';

export const authRouter = Router();

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 40,
  standardHeaders: true,
  legacyHeaders: false,
  skip: () => process.env.NODE_ENV === 'test',
  message: {
    error: {
      code: 'RATE_LIMITED',
      message: 'Too many authentication attempts. Please try again in a few minutes.',
    },
  },
});

function toUserDTO(user: {
  _id: { toString(): string };
  name: string;
  email: string;
  createdAt: Date;
}): UserDTO {
  return {
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    createdAt: user.createdAt.toISOString(),
  };
}

authRouter.post(
  '/register',
  authLimiter,
  asyncHandler(async (req, res) => {
    const parsed = registerSchema.parse(req.body);

    const existing = await User.findOne({ email: parsed.email }).lean();
    if (existing) {
      throw new AppError(
        409,
        'EMAIL_IN_USE',
        'An account with this email address already exists.'
      );
    }

    const passwordHash = await bcrypt.hash(parsed.password, 12);
    const user = await User.create({
      name: parsed.name,
      email: parsed.email,
      passwordHash,
    });

    const token = signAuthToken(user._id.toString());
    setAuthCookie(res, token);

    res.status(201).json({
      user: toUserDTO(user),
    });
  })
);

authRouter.post(
  '/login',
  authLimiter,
  asyncHandler(async (req, res) => {
    const parsed = loginSchema.parse(req.body);

    const user = await User.findOne({ email: parsed.email }).select('+passwordHash');
    if (!user) {
      throw new AppError(401, 'INVALID_CREDENTIALS', 'Invalid email or password.');
    }

    const passwordMatches = await bcrypt.compare(parsed.password, user.passwordHash);
    if (!passwordMatches) {
      throw new AppError(401, 'INVALID_CREDENTIALS', 'Invalid email or password.');
    }

    const token = signAuthToken(user._id.toString());
    setAuthCookie(res, token);

    res.status(200).json({
      user: toUserDTO(user),
    });
  })
);

authRouter.post('/logout', (_req, res) => {
  clearAuthCookie(res);
  res.status(200).json({ ok: true });
});

authRouter.get(
  '/me',
  requireAuth,
  asyncHandler(async (req, res) => {
    const user = req.user!;
    res.status(200).json({
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        createdAt: user.createdAt,
      } satisfies UserDTO,
    });
  })
);
