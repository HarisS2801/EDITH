import cors from 'cors';
import rateLimit from 'express-rate-limit';
import helmet from 'helmet';
import type { NextFunction, Request, Response } from 'express';
import type { ZodSchema } from 'zod';
import { env } from '../config/env.js';

export const helmetMiddleware = helmet({
  contentSecurityPolicy: false,
});

export const corsMiddleware = cors({
  origin: env.CORS_ORIGIN.split(',').map((s) => s.trim()),
  methods: ['GET', 'POST', 'OPTIONS'],
  credentials: false,
});

export const apiRateLimiter = rateLimit({
  windowMs: env.RATE_LIMIT_WINDOW_MS,
  max: env.RATE_LIMIT_MAX_REQUESTS,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many requests, please slow down briefly.' },
});

export function validateBody<T>(schema: ZodSchema<T>) {
  return (req: Request, res: Response, next: NextFunction) => {
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: 'Validation failed',
        details: parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`),
      });
      return;
    }
    req.body = parsed.data;
    next();
  };
}
