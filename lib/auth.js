import { SignJWT, jwtVerify } from 'jose';
import { cookies } from 'next/headers';
import { createHash } from 'node:crypto';

const COOKIE = 'sess16';
function key() {
  const s = process.env.SESSION_SECRET;
  if (s && s.length >= 32) return new TextEncoder().encode(s);
  // Sem SESSION_SECRET: deriva uma chave secreta da ligação à base de dados (só existe no servidor).
  const base = process.env.DATABASE_URL || process.env.POSTGRES_URL;
  if (!base) throw new Error('SESSION_SECRET em falta (mínimo 32 caracteres)');
  return createHash('sha256').update('sess16|' + base).digest();
}

export async function setSession(payload) {
  const token = await new SignJWT(payload).setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt().setExpirationTime(payload.role === 'admin' ? '12h' : '30d').sign(key());
  const c = await cookies();
  c.set(COOKIE, token, { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', path: '/',
    maxAge: payload.role === 'admin' ? 60 * 60 * 12 : 60 * 60 * 24 * 30 });
}

export async function clearSession() {
  const c = await cookies();
  c.delete(COOKIE);
}

export async function getSession() {
  const c = await cookies();
  const t = c.get(COOKIE)?.value;
  if (!t) return null;
  try { const { payload } = await jwtVerify(t, key()); return payload; } catch { return null; }
}
