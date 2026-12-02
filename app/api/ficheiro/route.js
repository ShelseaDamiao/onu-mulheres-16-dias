import { sql } from '@/lib/db';
import { getSession } from '@/lib/auth';
import { ok, fail, str, newId } from '@/lib/util';
import { ensureFicheiros, infoFicheiro, PARTE, MAX_DB, TIPOS } from '@/lib/ficheiros';

// Carregamento de evidências para a base de dados, em partes.
// POST JSON {tipo, nome, tam} → {id}; depois PUT ?id=&n= com cada parte (binário).
export async function POST(req) {
  const s = await getSession();
  if (s?.role !== 'p') return fail('Sem sessão', 401);
  const b = await req.json().catch(() => ({}));
  const tipo = str(b.tipo, 80).toLowerCase(), tam = Math.floor(Number(b.tam));
  if (!TIPOS.test(tipo)) return fail('Tipo de ficheiro não aceite. Use fotos, PDF, vídeo ou áudio.');
  if (!(tam > 0)) return fail('Ficheiro vazio.');
  if (tam > MAX_DB) return fail(`O ficheiro tem mais de ${MAX_DB / 1024 / 1024} MB. Para vídeos longos, partilhe um link (YouTube, Facebook, Drive) no relato.`);
  await ensureFicheiros();
  const id = newId('f'), partes = Math.ceil(tam / PARTE);
  await sql()`INSERT INTO ficheiros (id, pid, tipo, nome, tam, partes) VALUES (${id}, ${s.pid}, ${tipo}, ${str(b.nome, 120)}, ${tam}, ${partes})`;
  return ok({ id, parte: PARTE, partes });
}

export async function PUT(req) {
  const s = await getSession();
  if (s?.role !== 'p') return fail('Sem sessão', 401);
  const p = new URL(req.url).searchParams, id = str(p.get('id'), 40), n = Math.floor(Number(p.get('n')));
  const f = await infoFicheiro(id);
  if (!f || f.pid !== s.pid) return fail('Sem permissão.', 403);
  if (!(n >= 0 && n < f.partes)) return fail('Parte inválida.');
  const buf = Buffer.from(await req.arrayBuffer());
  const esperado = n === f.partes - 1 ? f.tam - n * PARTE : PARTE;
  if (buf.length !== esperado) return fail('Parte com tamanho errado. Tente novamente.');
  const q = sql();
  await q`INSERT INTO ficheiro_partes (fid, n, dados) VALUES (${id}, ${n}, decode(${buf.toString('base64')}, 'base64'))
          ON CONFLICT (fid, n) DO UPDATE SET dados = EXCLUDED.dados`;
  const [c] = await q`SELECT count(*)::int AS k FROM ficheiro_partes WHERE fid = ${id}`;
  if (c.k === f.partes) await q`UPDATE ficheiros SET completo = true WHERE id = ${id}`;
  return ok({ ok: true, completo: c.k === f.partes });
}
