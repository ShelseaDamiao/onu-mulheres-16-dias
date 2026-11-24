import bcrypt from 'bcryptjs';
import { randomInt } from 'node:crypto';
import { sql, ensure } from '@/lib/db';
import { getSession } from '@/lib/auth';
import { ok, fail, str } from '@/lib/util';

export async function POST(req) {
  const s = await getSession();
  if (s?.role !== 'admin') return fail('Sem permissão', 403);
  const b = await req.json().catch(() => ({}));
  const pin = String(randomInt(100000, 999999));
  await ensure();
  const r = await sql()`UPDATE participants SET pin_hash = ${await bcrypt.hash(pin, 10)}, falhas = 0, bloqueado_ate = NULL WHERE id = ${str(b.id, 60)} RETURNING id`;
  if (!r.length) return fail('Participante não encontrado.', 404);
  return ok({ pin });
}
