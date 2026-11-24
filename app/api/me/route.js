import { sql, ensure } from '@/lib/db';
import { getSession } from '@/lib/auth';
import { ok, fail, str, publicProfile, GRUPOS, PROV } from '@/lib/util';

export async function GET() {
  const s = await getSession();
  if (!s) return fail('Sem sessão', 401);
  if (s.role === 'admin') return ok({ role: 'admin' });
  await ensure();
  const q = sql();
  const [p] = await q`SELECT * FROM participants WHERE id = ${s.pid}`;
  if (!p) return fail('Sem sessão', 401);
  const acts = await q`SELECT id, dados, validacao, nota_val FROM activities WHERE participant_id = ${s.pid}`;
  return ok({ role: 'p', profile: publicProfile(p), acts: acts.map(a => ({ ...a.dados, id: a.id, val: { estado: a.validacao, nota: a.nota_val } })) });
}

export async function PUT(req) {
  const s = await getSession();
  if (!s || s.role !== 'p') return fail('Sem sessão', 401);
  const b = await req.json().catch(() => ({}));
  if (!str(b.nome) || !GRUPOS.includes(b.grupo) || !PROV.includes(b.prov)) return fail('Preencha nome, grupo e província.');
  await ensure();
  await sql()`UPDATE participants SET nome = ${str(b.nome, 120)}, grupo = ${b.grupo}, org = ${str(b.org, 160)}, prov = ${b.prov}, dist = ${str(b.dist, 120)} WHERE id = ${s.pid}`;
  return ok({ ok: true });
}
