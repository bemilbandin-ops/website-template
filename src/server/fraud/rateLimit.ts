type Entry = { count: number; resetsAt: number };

// ponytail: process-local limiter; replace with shared storage when running multiple instances.
const attempts = new Map<string, Entry>();

export const checkRateLimit = (
  key: string,
  maximum: number,
  windowMs: number,
) => {
  const now = Date.now();
  const existing = attempts.get(key);
  if (!existing || existing.resetsAt <= now) {
    attempts.set(key, { count: 1, resetsAt: now + windowMs });
    return true;
  }
  if (existing.count >= maximum) return false;
  existing.count += 1;
  return true;
};

export const resetRateLimits = () => attempts.clear();
