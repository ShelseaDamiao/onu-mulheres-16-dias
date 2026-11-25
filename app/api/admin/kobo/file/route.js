import { getSession } from '@/lib/auth';
import { koboConf } from '@/lib/kobo';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

// Abre um anexo (foto, áudio, vídeo) de uma submissão do Kobo para a equipa, sem expor o token.
export async function GET(req) {
  const s = await getSession();
  if (s?.role !== 'admin') return new Response('Sem permissão', { status: 403 });
  const { token, server } = koboConf();
  if (!token) return new Response('O Kobo não está ligado', { status: 404 });
  const p = new URL(req.url).searchParams;
  let u;
  try { u = new URL(p.get('u') || ''); } catch { return new Response('Ficheiro inválido', { status: 400 }); }
  const host = u.hostname.toLowerCase();
  let base = '';
  try { base = new URL(server).hostname.toLowerCase(); } catch {}
  const permitido = u.protocol === 'https:' && (host === base || /(^|\.)kobotoolbox\.org$/.test(host) || /(^|\.)humanitarianresponse\.info$/.test(host));
  if (!permitido) return new Response('Ficheiro inválido', { status: 400 });
  const r = await fetch(u, { headers: { Authorization: `Token ${token}` }, cache: 'no-store' }).catch(() => null);
  if (!r || !r.ok || !r.body) return new Response('Ficheiro não encontrado', { status: r && (r.status === 401 || r.status === 403) ? 403 : 404 });
  const nome = String(p.get('n') || decodeURIComponent(u.pathname.split('/').filter(Boolean).pop() || 'anexo')).replace(/[^\w.\- ]/g, '_').slice(0, 120) || 'anexo';
  return new Response(r.body, {
    headers: {
      'content-type': r.headers.get('content-type') || 'application/octet-stream',
      'content-disposition': `${p.get('dl') ? 'attachment' : 'inline'}; filename="${nome}"`,
      'cache-control': 'private, max-age=3600',
      'x-content-type-options': 'nosniff',
    },
  });
}
