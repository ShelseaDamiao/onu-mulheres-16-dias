import { sql, ensure } from '@/lib/db';
import { getSession } from '@/lib/auth';
import { AGENCIAS } from '@/lib/util';
import { ok, fail, str, normTel, normEmail, publicProfile, GRUPOS, PROV } from '@/lib/util';

export async function GET() {
  const s = await getSession();
  if (!s) return fail('Sem sessão', 401);
  if (s.role === 'admin') return ok({ role: 'admin' });
  await ensure();
  const q = sql();
  const [p] = await q`SELECT * FROM participants WHERE id = ${s.pid}`;
  if (!p) return fail('Sem sessão', 401);
  const acts = await q`SELECT id, dados, validacao, nota_val FROM activities WHERE participant_id = ${s.pid}`;
  const membro = JSON.stringify([{ id: s.pid }]);
  const emGrupo = await q`SELECT a.id, a.dados, a.validacao, a.nota_val, p.nome FROM activities a JOIN participants p ON p.id = a.participant_id
    WHERE a.participant_id <> ${s.pid} AND a.dados->'membros' @> ${membro}::jsonb`;
  return ok({ role: 'p', profile: publicProfile(p), acts: acts.map(a => ({ ...a.dados, id: a.id, val: { estado: a.validacao, nota: a.nota_val } })),
    grupo: emGrupo.map(a => ({ ...a.dados, id: a.id, org: a.nome, val: { estado: a.validacao, nota: a.nota_val } })) });
}

export async function PUT(req) {
  const s = await getSession();
  if (!s || s.role !== 'p') return fail('Sem sessão', 401);
  const b = await req.json().catch(() => ({}));
  if (!str(b.nome) || !GRUPOS.includes(b.grupo) || !PROV.includes(b.prov)) return fail('Preencha nome, grupo e província.');
  const email = normEmail(b.email), whatsapp = normTel(b.wa);
  if (str(b.email) && !email) return fail('O e-mail não parece válido. Corrija-o ou deixe o campo vazio.');
  if (whatsapp.length < 9) return fail('Indique um número de WhatsApp válido.');
  await ensure();
  if (email) {
    const exe = await sql()`SELECT id FROM participants WHERE (email = ${email} OR contacto = ${email}) AND id <> ${s.pid}`;
    if (exe.length) return fail('Este e-mail já está noutro registo.', 409);
  }
  await sql()`UPDATE participants SET nome = ${str(b.nome, 120)}, grupo = ${b.grupo}, org = ${str(b.org, 160)}, prov = ${b.prov}, dist = ${str(b.dist, 120)}, email = ${email || null}, whatsapp = ${whatsapp} WHERE id = ${s.pid}`;
  if (AGENCIAS.includes(b.ag)) await sql()`UPDATE participants SET agencia = ${b.ag} WHERE id = ${s.pid}`;
  return ok({ ok: true, email, wa: whatsapp });
}
