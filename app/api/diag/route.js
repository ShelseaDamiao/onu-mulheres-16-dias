import { sql } from '@/lib/db';
import { ensureFicheiros } from '@/lib/ficheiros';
import { ok } from '@/lib/util';

// Diagnóstico sem dados pessoais: espaço usado na base de dados e carregamentos recentes.
export const dynamic = 'force-dynamic';
export async function GET() {
  await ensureFicheiros();
  const q = sql();
  const [db] = await q`SELECT pg_database_size(current_database())::bigint AS bytes`;
  const [f] = await q`SELECT count(*)::int AS n, coalesce(sum(tam),0)::bigint AS bytes, count(*) FILTER (WHERE NOT completo)::int AS incompletos FROM ficheiros`;
  const dias = await q`SELECT to_char(criado AT TIME ZONE 'Africa/Maputo','YYYY-MM-DD') AS dia, count(*)::int AS n, count(*) FILTER (WHERE completo)::int AS ok, coalesce(sum(tam),0)::bigint AS bytes FROM ficheiros WHERE criado > now() - interval '5 days' GROUP BY 1 ORDER BY 1`;
  let teste = 'ok';
  try { await q`CREATE TABLE IF NOT EXISTS diag_t (x bytea)`; await q`INSERT INTO diag_t VALUES (decode(repeat('ab', 2000), 'hex'))`; await q`DELETE FROM diag_t`; } catch (e) { teste = String(e.message || e).slice(0, 300); }
  return ok({ dbMB: Math.round(Number(db.bytes) / 1048576), ficheiros: f.n, ficheirosMB: Math.round(Number(f.bytes) / 1048576), incompletos: f.incompletos, dias, teste });
}
