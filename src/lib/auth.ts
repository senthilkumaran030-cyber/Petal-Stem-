import crypto from 'node:crypto';
import { cookies } from 'next/headers';
import type { StaffRole } from './types';

export const STAFF_COOKIE_NAME = 'ps_staff_session';
export const CUSTOMER_COOKIE_NAME = 'ps_customer_session';

function getSessionSecret(): string {
  return process.env.ADMIN_SESSION_SECRET || 'dev-petal-stem-session-secret-change-in-production';
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const [salt, expectedHex] = storedHash.split(':');
  if (!salt || !expectedHex) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(expectedHex, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

export interface StaffSession {
  id: string;
  name: string;
  email: string;
  role: StaffRole;
  exp: number;
}

export interface CustomerSession {
  id: string;
  name: string;
  email: string;
  phone: string;
  exp: number;
}

function signToken(payload: object): string {
  const json = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', getSessionSecret()).update(json).digest('base64url');
  return `${json}.${sig}`;
}

function verifyToken<T extends { exp: number }>(token: string | undefined): T | null {
  if (!token || !token.includes('.')) return null;
  const [json, sig] = token.split('.');
  if (!json || !sig) return null;
  const expectedSig = crypto.createHmac('sha256', getSessionSecret()).update(json).digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }
  try {
    const data = JSON.parse(Buffer.from(json, 'base64url').toString('utf8')) as T;
    if (typeof data.exp !== 'number' || data.exp < Date.now()) {
      return null;
    }
    return data;
  } catch {
    return null;
  }
}

export function createStaffSessionToken(staff: { id: string; name: string; email: string; role: StaffRole }): string {
  const payload: StaffSession = {
    ...staff,
    exp: Date.now() + 1000 * 60 * 60 * 12, // 12 hours
  };
  return signToken(payload);
}

export function createCustomerSessionToken(customer: { id: string; name: string; email: string; phone: string }): string {
  const payload: CustomerSession = {
    ...customer,
    exp: Date.now() + 1000 * 60 * 60 * 24 * 14, // 14 days
  };
  return signToken(payload);
}

export async function getStaffSession(): Promise<StaffSession | null> {
  const store = await cookies();
  const token = store.get(STAFF_COOKIE_NAME)?.value;
  return verifyToken<StaffSession>(token);
}

export async function getCustomerSession(): Promise<CustomerSession | null> {
  const store = await cookies();
  const token = store.get(CUSTOMER_COOKIE_NAME)?.value;
  return verifyToken<CustomerSession>(token);
}

export async function requireStaff(allowedRoles?: StaffRole[]): Promise<StaffSession> {
  const session = await getStaffSession();
  if (!session) {
    throw new Error('UNAUTHORIZED');
  }
  if (allowedRoles && !allowedRoles.includes(session.role)) {
    throw new Error('FORBIDDEN');
  }
  return session;
}

// RFC 6238 TOTP (optional staff 2FA without external dependencies)
const BASE32_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';

export function generateTotpSecret(): string {
  const bytes = crypto.randomBytes(20);
  let out = '';
  for (let i = 0; i < bytes.length; i++) {
    out += BASE32_ALPHABET[bytes[i] % 32];
  }
  return out;
}

function decodeBase32(secret: string): Buffer {
  const clean = secret.toUpperCase().replace(/[^A-Z2-7]/g, '');
  let bits = '';
  for (const ch of clean) {
    const idx = BASE32_ALPHABET.indexOf(ch);
    if (idx >= 0) bits += idx.toString(2).padStart(5, '0');
  }
  const bytes: number[] = [];
  for (let i = 0; i + 8 <= bits.length; i += 8) {
    bytes.push(parseInt(bits.slice(i, i + 8), 2));
  }
  return Buffer.from(bytes);
}

export function computeTotpCode(secret: string, timeStepOffset = 0): string {
  const key = decodeBase32(secret);
  const counter = Math.floor(Date.now() / 1000 / 30) + timeStepOffset;
  const buf = Buffer.alloc(8);
  buf.writeBigUInt64BE(BigInt(counter));
  const hmac = crypto.createHmac('sha1', key).update(buf).digest();
  const offset = hmac[hmac.length - 1] & 0x0f;
  const code =
    ((hmac[offset] & 0x7f) << 24) |
    ((hmac[offset + 1] & 0xff) << 16) |
    ((hmac[offset + 2] & 0xff) << 8) |
    (hmac[offset + 3] & 0xff);
  return String(code % 1_000_000).padStart(6, '0');
}

export function verifyTotpCode(secret: string, code: string): boolean {
  const normalized = code.trim();
  if (!/^\d{6}$/.test(normalized)) return false;
  return [-1, 0, 1].some((offset) => computeTotpCode(secret, offset) === normalized);
}
