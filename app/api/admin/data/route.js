import { sql, ensure } from '@/lib/db';
import { getSession } from '@/lib/auth';
import { ok, fail, publicProfile } from '@/lib/util';

export async function GET() {
  const s = await getSession();
  if (s?.role !== 'admin') return fail('Sem permissão', 403);
  await ensure();
  const q = sql();
  const ppl = await q`SELECT * FROM participants ORDER BY nome`;
  const acts = await q`SELECT id, participant_id, dados, validacao, nota_val, kobo_erro, (kobo_em IS NOT NULL AND kobo_em >= actualizado) AS kobo_ok FROM activities`;
  const by = {};
  for (const a of acts) (by[a.participant_id] ||= []).push({ ...a.dados, id: a.id, val: { estado: a.validacao, nota: a.nota_val }, kobo: process.env.KOBO_TOKEN ? (a.kobo_ok ? 'ok' : a.kobo_erro ? 'erro' : 'pendente') : '', koboErro: a.kobo_erro || '' });
  return ok({ people: ppl.map(p => ({ uid: p.id, profile: publicProfile(p), acts: by[p.id] || [] })) });
}
