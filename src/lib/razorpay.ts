import crypto from 'node:crypto';

export function isRazorpayLiveConfigured(): boolean {
  return (
    process.env.PAYMENT_MODE === 'razorpay' &&
    Boolean(process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID) &&
    Boolean(process.env.RAZORPAY_KEY_SECRET)
  );
}

function getSandboxSecret(): string {
  return process.env.ADMIN_SESSION_SECRET || 'dev-petal-stem-session-secret-change-in-production';
}

export interface CreatedPaymentOrder {
  provider: 'razorpay' | 'sandbox';
  razorpayOrderId: string;
  amountPaise: number;
  currency: 'INR';
  keyId: string | null;
  sandboxSignatureHint?: string;
}

export async function createGatewayOrder(params: {
  amountInr: number;
  receiptOrderNumber: string;
}): Promise<CreatedPaymentOrder> {
  const amountPaise = Math.round(params.amountInr * 100);

  if (!isRazorpayLiveConfigured()) {
    const razorpayOrderId = `order_sandbox_${crypto.randomBytes(6).toString('hex')}`;
    return {
      provider: 'sandbox',
      razorpayOrderId,
      amountPaise,
      currency: 'INR',
      keyId: null,
    };
  }

  const keyId = process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID!;
  const keySecret = process.env.RAZORPAY_KEY_SECRET!;
  const auth = Buffer.from(`${keyId}:${keySecret}`).toString('base64');

  const res = await fetch('https://api.razorpay.com/v1/orders', {
    method: 'POST',
    headers: {
      Authorization: `Basic ${auth}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      amount: amountPaise,
      currency: 'INR',
      receipt: params.receiptOrderNumber,
      payment_capture: 1,
    }),
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Razorpay order creation failed (${res.status}): ${text}`);
  }

  const data = (await res.json()) as { id: string };
  return {
    provider: 'razorpay',
    razorpayOrderId: data.id,
    amountPaise,
    currency: 'INR',
    keyId,
  };
}

export function computeSandboxPaymentSignature(razorpayOrderId: string, razorpayPaymentId: string): string {
  return crypto
    .createHmac('sha256', getSandboxSecret())
    .update(`${razorpayOrderId}|${razorpayPaymentId}`)
    .digest('hex');
}

export function verifyGatewaySignature(params: {
  provider: string;
  razorpayOrderId: string;
  razorpayPaymentId: string;
  signature: string;
}): boolean {
  if (params.provider === 'sandbox') {
    const expected = computeSandboxPaymentSignature(params.razorpayOrderId, params.razorpayPaymentId);
    const a = Buffer.from(expected);
    const b = Buffer.from(params.signature);
    return a.length === b.length && crypto.timingSafeEqual(a, b);
  }

  const secret = process.env.RAZORPAY_KEY_SECRET;
  if (!secret) return false;

  const expected = crypto
    .createHmac('sha256', secret)
    .update(`${params.razorpayOrderId}|${params.razorpayPaymentId}`)
    .digest('hex');

  const a = Buffer.from(expected);
  const b = Buffer.from(params.signature);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

export function verifyRazorpayWebhookSignature(rawBody: string, signature: string | null): boolean {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
  if (!secret || !signature) return false;
  const expected = crypto.createHmac('sha256', secret).update(rawBody).digest('hex');
  const a = Buffer.from(expected);
  const b = Buffer.from(signature);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}
