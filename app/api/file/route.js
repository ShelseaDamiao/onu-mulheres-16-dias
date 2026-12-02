import { get } from '@vercel/blob';
import { getSession } from '@/lib/auth';
import { sql } from '@/lib/db';
import { isBlobUrl } from '@/lib/util';
import { isDbRef, dbId, infoFicheiro, lerParte, PARTE } from '@/lib/ficheiros';

// Abre uma evidência do armazenamento privado.
// Só o próprio participante (ficheiros em evid/<id>/) ou a equipa ONU Mulheres têm acesso.
export async function GET(req) {
  const s = await getSession();
  if (!s) return new Response('Sem sessão', { status: 401 });
  const url = new URL(req.url).searchParams.get('u') || '';
  if (isDbRef(url)) return daBase(req, s, dbId(url));
  if (!isBlobUrl(url)) return new Response('Ficheiro inválido', { status: 400 });
  const path = new URL(url).pathname;
  if (s.role !== 'admin' && !(s.role === 'p' && (path.startsWith(`/evid/${s.pid}/`) || await membroDe(s.pid, url)))) return new Response('Sem permissão', { status: 403 });
  const r = await get(url, { access: 'private' }).catch(() => null);
  if (!r?.stream) return new Response('Ficheiro não encontrado', { status: 404 });
  const nome = decodeURIComponent(path.split('/').pop() || 'ficheiro').replace(/[^\w.\- ]/g, '_');
  return new Response(r.stream, {
    headers: {
      'content-type': r.blob?.contentType || 'application/octet-stream',
      'content-disposition': `${new URL(req.url).searchParams.get('dl') ? 'attachment' : 'inline'}; filename="${nome}"`,
      // Cada ficheiro tem um endereço único e nunca muda: o navegador guarda-o e não o volta a pedir.
      'cache-control': 'private, max-age=31536000, immutable',
      'x-content-type-options': 'nosniff',
    },
  });
}

// Ficheiros guardados na base de dados: enviados parte a parte (suporta Range, para vídeo e áudio).
async function daBase(req, s, id) {
  const f = await infoFicheiro(id).catch(() => null);
  if (!f?.completo) return new Response('Ficheiro não encontrado', { status: 404 });
  if (s.role !== 'admin' && !(s.role === 'p' && (s.pid === f.pid || await membroDe(s.pid, 'db:' + id)))) return new Response('Sem permissão', { status: 403 });
  const dl = new URL(req.url).searchParams.get('dl');
  const nome = (f.nome || 'ficheiro').normalize('NFD').replace(/[^\w.\- ]/g, '_');
  let ini = 0, fim = f.tam - 1, parcial = false;
  const m = /bytes=(\d*)-(\d*)/.exec(req.headers.get('range') || '');
  if (m && (m[1] || m[2])) {
    if (m[1]) { ini = Number(m[1]); if (m[2]) fim = Math.min(Number(m[2]), f.tam - 1); }
    else { ini = Math.max(0, f.tam - Number(m[2])); }
    if (ini > fim || ini >= f.tam) return new Response(null, { status: 416, headers: { 'content-range': `bytes */${f.tam}` } });
    // Responde no máximo até ao fim da parte onde começa (o navegador pede o resto a seguir).
    fim = Math.min(fim, (Math.floor(ini / PARTE) + 1) * PARTE - 1);
    parcial = true;
  }
  const p0 = Math.floor(ini / PARTE), p1 = Math.floor(fim / PARTE);
  let n = p0;
  const stream = new ReadableStream({
    async pull(c) {
      if (n > p1) return c.close();
      const b = await lerParte(id, n).catch(() => null);
      if (!b) return c.error(new Error('parte em falta'));
      const base = n * PARTE, a = Math.max(0, ini - base), z = Math.min(b.length, fim - base + 1);
      c.enqueue(new Uint8Array(b.subarray(a, z))); n++;
    },
  });
  const h = {
    'content-type': f.tipo, 'content-length': String(fim - ini + 1), 'accept-ranges': 'bytes',
    'content-disposition': `${dl ? 'attachment' : 'inline'}; filename="${nome}"`,
    'cache-control': 'private, max-age=31536000, immutable', 'x-content-type-options': 'nosniff',
  };
  if (parcial) h['content-range'] = `bytes ${ini}-${fim}/${f.tam}`;
  return new Response(stream, { status: parcial ? 206 : 200, headers: h });
}

// Membros de uma actividade em grupo também vêem as evidências que quem organiza carregou.
async function membroDe(pid, ref) {
  const membro = JSON.stringify([{ id: pid }]), alvo = JSON.stringify([{ url: ref }]), alvoTh = JSON.stringify([{ th: ref }]);
  const r = await sql()`SELECT 1 FROM activities WHERE dados->'membros' @> ${membro}::jsonb
    AND (dados->'ev' @> ${alvo}::jsonb OR dados->'ev' @> ${alvoTh}::jsonb) LIMIT 1`.catch(() => []);
  return r.length > 0;
}
