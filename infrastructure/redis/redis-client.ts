// @/infrastructure/redis/redis-client.ts
import "server-only";

import { Redis } from "@upstash/redis";

import { logRedisError, parseRedisError } from "./redis-error-parser";
import type { AppRedisClient, RedisOperation, RedisResult } from "./redis.types";

let cachedRedisClient: AppRedisClient | null = null;
let errorCoolDownUntil = 0; // Timestamp (in ms) until which the client remains idle

const COOL_DOWN_DURATION_MS = 5 * 60 * 1000; // 5 minutes

function isTransientError(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const err = error as {
    status?: unknown;
    statusCode?: unknown;
    code?: unknown;
    cause?: { code?: unknown };
    message?: unknown;
  };

  const status =
    typeof err.status === "number"
      ? err.status
      : typeof err.statusCode === "number"
        ? err.statusCode
        : undefined;
  if (status === 429 || (status !== undefined && status >= 500)) return true;

  const code =
    typeof err.code === "string"
      ? err.code
      : typeof err.cause?.code === "string"
        ? err.cause.code
        : undefined;
  if (
    code &&
    [
      "ECONNRESET",
      "ECONNREFUSED",
      "ETIMEDOUT",
      "EAI_AGAIN",
      "ENOTFOUND",
      "UND_ERR_CONNECT_TIMEOUT",
      "UND_ERR_HEADERS_TIMEOUT",
      "UND_ERR_BODY_TIMEOUT",
      "UND_ERR_SOCKET",
    ].includes(code)
  ) {
    return true;
  }

  const msg = typeof err.message === "string" ? err.message.toLowerCase() : "";
  return (
    msg.includes("fetch failed") ||
    msg.includes("timeout") ||
    msg.includes("temporarily unavailable") ||
    msg.includes("rate limit")
  );
}

function tripCooldown(operation: RedisOperation, error: unknown): void {
  errorCoolDownUntil = Date.now() + COOL_DOWN_DURATION_MS;
  cachedRedisClient = null;
  logRedisError(operation, error);
}

function createUpstashClient(): AppRedisClient {
  // Automatically reads UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN
  const client = Redis.fromEnv();

  return new Proxy(client, {
    get(target, prop, receiver) {
      const value = Reflect.get(target, prop, receiver);
      if (typeof value !== "function") return value;

      return (...args: unknown[]) => {
        const op = String(prop).toUpperCase() as RedisOperation ?? "CONNECT";
        try {
          const result = value.apply(target, args);

          // Promise-returning Redis commands
          if (result && typeof (result as PromiseLike<unknown>).then === "function") {
            return Promise.resolve(result).catch((error: unknown) => {
              if (isTransientError(error)) {
                tripCooldown(op, error);
              }
              throw error;
            });
          }

          return result;
        } catch (error) {
          if (isTransientError(error)) {
            tripCooldown(op, error);
          }
          throw error;
        }
      };
    },
  });
}

export async function getRedisClient(): Promise<RedisResult<AppRedisClient>> {
  const now = Date.now();

  // Check if we are currently in the 5-minute idle/cool-down period after an error
  if (now < errorCoolDownUntil) {
    const remainingSeconds = Math.ceil((errorCoolDownUntil - now) / 1000);
    const customError = new Error(
      `Redis client is idle due to a recent connection error. Retrying in ${Math.ceil(remainingSeconds / 60)} minutes.`
    );
    return { error: parseRedisError(customError, "CONNECT") };
  }

  try {
    if (!cachedRedisClient) {
      cachedRedisClient = createUpstashClient();
    }
    return { data: cachedRedisClient };
  } catch (error) {
    // Trigger the 5-minute cool-down window
    tripCooldown("CONNECT", error);
    return { error: parseRedisError(error, "CONNECT") };
  }
}

export async function disconnectRedis(): Promise<RedisResult<null>> {
  cachedRedisClient = null;
  return { data: null };
}