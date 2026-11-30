import { del } from '@vercel/blob';
import { sql, ensure } from '@/lib/db';
import { getSession } from '@/lib/auth';
import { ok, fail, cleanActivity } from '@/lib/util';
import { after } from 'next/server';
import { syncActivity, koboApagar } from '@/lib/koboSync';

async function owner(id) {
  const [r] = await sql()`SELECT participant_id, dados, kobo_iid FROM activities WHERE id = ${id}`;
  return r;
}

export async function PUT(req, { params }) {
  const s = await getSession();
  if (!s || s.role !== 'p') return fail('Sem sessão', 401);
  const { id } = await params;
  if (!/^[a-z0-9]{6,40}$/i.test(id)) return fail('Identificador inválido.');
  const body = await req.json().catch(() => null);
  if (!body) return fail('Dados inválidos.');
  const d = cleanActivity(body);
  if (!d.tipo || !d.titulo || !d.local || !d.data) return fail('Preencha tipo, título, local e data.');
  await ensure();
  const ex = await owner(id);
  if (ex && ex.participant_id !== s.pid) return fail('Sem permissão.', 403);
  // Actividade em grupo: só entram voluntários com perfil na plataforma (e não o próprio).
  if (d.emgrupo) {
    const ids = d.membros.filter(m => m !== s.pid);
    const reg = ids.length ? await sql()`SELECT id, nome FROM participants WHERE id = ANY(${ids})` : [];
    const nomes = Object.fromEntries(reg.map(p => [p.id, p.nome]));
    d.membros = ids.filter(m => nomes[m]).map(m => ({ id: m, nome: nomes[m] }));
    if (!d.membros.length) return fail('Adicione pelo menos um membro do grupo com perfil na plataforma.');
  } else d.membros = [];
  const json = JSON.stringify(d);
  if (ex) await sql()`UPDATE activities SET dados = ${json}::jsonb, actualizado = now() WHERE id = ${id}`;
  else await sql()`INSERT INTO activities (id, participant_id, dados) VALUES (${id}, ${s.pid}, ${json}::jsonb)`;
  after(() => syncActivity(id).catch(() => {}));
  return ok({ ok: true });
}

export async function DELETE(req, { params }) {
  const s = await getSession();
  if (!s || s.role !== 'p') return fail('Sem sessão', 401);
  const { id } = await params;
  await ensure();
  const ex = await owner(id);
  if (!ex) return ok({ ok: true });
  if (ex.participant_id !== s.pid) return fail('Sem permissão.', 403);
  const urls = (ex.dados?.ev || []).map(e => e.url).filter(Boolean);
  await sql()`DELETE FROM activities WHERE id = ${id}`;
  if (urls.length) await del(urls).catch(() => {});
  if (ex.kobo_iid) after(() => koboApagar(ex.kobo_iid).catch(() => {}));
  return ok({ ok: true });
}
