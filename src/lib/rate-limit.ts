const buckets = new Map<string, { count: number; resetAt: number }>();

export function checkRateLimit(
  key: string,
  limit = 20,
  windowMs = 60_000
): { allowed: boolean; remaining: number; retryAfterSeconds: number } {
  const now = Date.now();
  const existing = buckets.get(key);
  if (!existing || existing.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return { allowed: true, remaining: limit - 1, retryAfterSeconds: 0 };
  }
  if (existing.count >= limit) {
    return {
      allowed: false,
      remaining: 0,
      retryAfterSeconds: Math.max(1, Math.ceil((existing.resetAt - now) / 1000)),
    };
  }
  existing.count += 1;
  return {
    allowed: true,
    remaining: Math.max(0, limit - existing.count),
    retryAfterSeconds: 0,
  };
}

export function getClientIp(headers: Headers): string {
  const forwarded = headers.get('x-forwarded-for');
  if (forwarded) return forwarded.split(',')[0].trim();
  return headers.get('x-real-ip') || '127.0.0.1';
}

export async function verifyTurnstileOrHoneypot(params: {
  honeypot?: string | null;
  turnstileToken?: string | null;
  ip?: string;
}): Promise<{ ok: boolean; error?: string }> {
  // Honeypot field must remain empty
  if (params.honeypot && params.honeypot.trim().length > 0) {
    return { ok: false, error: 'Spam check failed.' };
  }

  const secret = process.env.TURNSTILE_SECRET_KEY;
  if (!secret) {
    // Turnstile not configured yet; honeypot + rate-limit remain active
    return { ok: true };
  }

  if (!params.turnstileToken) {
    return { ok: false, error: 'Please complete the human verification check.' };
  }

  try {
    const res = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        secret,
        response: params.turnstileToken,
        remoteip: params.ip ?? '',
      }),
    });
    const data = (await res.json()) as { success?: boolean };
    if (!data.success) {
      return { ok: false, error: 'Verification expired. Please retry.' };
    }
    return { ok: true };
  } catch {
    return { ok: false, error: 'Unable to verify Turnstile token right now.' };
  }
}
