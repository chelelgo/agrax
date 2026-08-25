import { Request, Response, NextFunction } from "express";
import { RateLimiterRedis, RateLimiterRes } from "rate-limiter-flexible";
import { redis } from "../middleware/queue.js";
import { asyncHandler } from "./errorHandler.js";

const userRateLimiter = new RateLimiterRedis({
  storeClient: redis,
  keyPrefix: "rl:user",
  points: 100,
  duration: 60,
  blockDuration: 60,
});

const authRateLimiter = new RateLimiterRedis({
  storeClient: redis,
  keyPrefix: "rl:auth",
  points: 10,
  duration: 60 * 15,
  blockDuration: 60 * 15,
});

const uploadRateLimiter = new RateLimiterRedis({
  storeClient: redis,
  keyPrefix: "rl:upload",
  points: 20,
  duration: 60,
  blockDuration: 60,
});

function handleRateLimitRejection(
  rejRes: RateLimiterRes,
  res: Response,
  errorMessage: string,
  defaultMessage: string,
) {
  const retrySecs = Math.round(rejRes.msBeforeNext / 1000) || 1;
  res.set("Retry-After", String(retrySecs));
  res.status(429).json({
    error: errorMessage,
    message: `${defaultMessage} Try again in ${retrySecs} seconds.`,
    retryAfter: retrySecs,
  });
}

export function userRateLimit() {
  return asyncHandler(async (req: Request, res: Response, next: NextFunction) => {
    const userId = (req as any).user?.userId || req.ip;
    const key = `user:${userId}`;

    try {
      await userRateLimiter.consume(key);
      next();
    } catch (rejRes) {
      handleRateLimitRejection(
        rejRes as RateLimiterRes,
        res,
        "Too many requests",
        "Rate limit exceeded.",
      );
    }
  });
}

export function authRateLimit() {
  return asyncHandler(async (req: Request, res: Response, next: NextFunction) => {
    const key = `auth:${req.ip}`;

    try {
      await authRateLimiter.consume(key);
      next();
    } catch (rejRes) {
      handleRateLimitRejection(
        rejRes as RateLimiterRes,
        res,
        "Too many authentication attempts",
        "Too many login attempts.",
      );
    }
  });
}

export function uploadRateLimit() {
  return asyncHandler(async (req: Request, res: Response, next: NextFunction) => {
    const userId = (req as any).user?.userId || req.ip;
    const key = `upload:${userId}`;

    try {
      await uploadRateLimiter.consume(key);
      next();
    } catch (rejRes) {
      handleRateLimitRejection(
        rejRes as RateLimiterRes,
        res,
        "Upload rate limit exceeded",
        "Too many uploads.",
      );
    }
  });
}

export async function resetUserRateLimit(userId: string) {
  await userRateLimiter.delete(`user:${userId}`);
}

export async function getUserRateLimitInfo(userId: string) {
  return userRateLimiter.get(`user:${userId}`);
}
