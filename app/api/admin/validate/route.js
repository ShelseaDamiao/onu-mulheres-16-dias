import { sql, ensure } from '@/lib/db';
import { getSession } from '@/lib/auth';
import { ok, fail, str, VAL } from '@/lib/util';

export async function POST(req) {
  const s = await getSession();
  if (s?.role !== 'admin') return fail('Sem permissão', 403);
  const b = await req.json().catch(() => ({}));
  if (!VAL.includes(b.estado)) return fail('Estado inválido.');
  await ensure();
  await sql()`UPDATE activities SET validacao = ${b.estado}, nota_val = ${str(b.nota, 1000)} WHERE id = ${str(b.id, 60)}`;
  return ok({ ok: true });
}
