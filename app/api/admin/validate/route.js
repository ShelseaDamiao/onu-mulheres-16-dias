import { sql, ensure } from '@/lib/db';
import { getSession } from '@/lib/auth';
import { ok, fail, str, VAL } from '@/lib/util';
import { after } from 'next/server';
import { syncActivity } from '@/lib/koboSync';

export async function POST(req) {
  const s = await getSession();
  if (s?.role !== 'admin') return fail('Sem permissão', 403);
  const b = await req.json().catch(() => ({}));
  if (!VAL.includes(b.estado)) return fail('Estado inválido.');
  // Uma actividade (id) ou várias de uma vez (ids). Sem "nota", o comentário existente mantém-se.
  const ids = [...new Set((Array.isArray(b.ids) ? b.ids : [b.id]).map(v => str(v, 60)).filter(Boolean))].slice(0, 500);
  if (!ids.length) return fail('Nenhuma actividade indicada.');
  await ensure();
  if (b.nota === undefined) await sql()`UPDATE activities SET validacao = ${b.estado}, actualizado = now() WHERE id = ANY(${ids})`;
  else await sql()`UPDATE activities SET validacao = ${b.estado}, nota_val = ${str(b.nota, 1000)}, actualizado = now() WHERE id = ANY(${ids})`;
  after(async () => { for (const id of ids) await syncActivity(id).catch(() => {}); });
  return ok({ ok: true, n: ids.length });
}
