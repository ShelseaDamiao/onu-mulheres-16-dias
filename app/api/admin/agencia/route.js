import { sql, ensure } from '@/lib/db';
import { getSession } from '@/lib/auth';
import { ok, fail, str, AGENCIAS } from '@/lib/util';

// A equipa indica ou corrige a agência responsável de um ou vários voluntários.
export async function POST(req) {
  const s = await getSession();
  if (s?.role !== 'admin') return fail('Sem permissão', 403);
  const b = await req.json().catch(() => ({}));
  const ag = str(b.ag, 40);
  if (ag && !AGENCIAS.includes(ag)) return fail('Agência inválida.');
  const ids = (Array.isArray(b.ids) ? b.ids : [b.id]).map(x => str(x, 60)).filter(Boolean).slice(0, 500);
  if (!ids.length) return fail('Nenhum voluntário indicado.');
  await ensure();
  const r = await sql()`UPDATE participants SET agencia = ${ag || null} WHERE id = ANY(${ids}) RETURNING id`;
  return ok({ n: r.length });
}
