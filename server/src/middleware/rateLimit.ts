import { Request, Response, NextFunction } from "express";
import { RateLimiterAbstract, RateLimiterRedis, RateLimiterRes } from "rate-limiter-flexible";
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

/** Failed logins allowed per IP + email before further attempts are refused. */
export const LOGIN_LIMIT = { points: 5, duration: 60 * 15 };

const loginRateLimiter = new RateLimiterRedis({
  storeClient: redis,
  keyPrefix: "rl:login",
  ...LOGIN_LIMIT,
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

/** Per-IP cap on account endpoints that send email or accept one-time tokens. */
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
        "Too many requests.",
      );
    }
  });
}

/**
 * Brute-force guard for login. Only failed attempts (401) count, keyed by IP
 * and email, and a successful login clears the count, so someone signing in
 * normally is never locked out and one mistyped account can't lock out others
 * behind the same IP.
 */
export function loginRateLimit(limiter: RateLimiterAbstract = loginRateLimiter) {
  return asyncHandler(async (req: Request, res: Response, next: NextFunction) => {
    const email = typeof req.body?.email === "string" ? req.body.email.trim().toLowerCase() : "";
    const key = `login:${req.ip}:${email}`;

    try {
      // Take the point up front so parallel attempts can't slip past the limit.
      await limiter.consume(key);
    } catch (rejRes) {
      handleRateLimitRejection(
        rejRes as RateLimiterRes,
        res,
        "Too many authentication attempts",
        "Too many login attempts.",
      );
      return;
    }

    res.on("finish", () => {
      // A failed login keeps its point; success clears the count and any other
      // outcome (validation error, server error) gives the point back.
      if (res.statusCode === 401) return;
      const settle = res.statusCode < 400 ? limiter.delete(key) : limiter.reward(key, 1);
      settle.catch(() => undefined);
    });

    next();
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
