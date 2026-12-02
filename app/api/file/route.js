import { get } from '@vercel/blob';
import { getSession } from '@/lib/auth';
import { isBlobUrl } from '@/lib/util';

// Abre uma evidência do armazenamento privado.
// Só o próprio participante (ficheiros em evid/<id>/) ou a equipa ONU Mulheres têm acesso.
export async function GET(req) {
  const s = await getSession();
  if (!s) return new Response('Sem sessão', { status: 401 });
  const url = new URL(req.url).searchParams.get('u') || '';
  if (!isBlobUrl(url)) return new Response('Ficheiro inválido', { status: 400 });
  const path = new URL(url).pathname;
  if (s.role !== 'admin' && !(s.role === 'p' && path.startsWith(`/evid/${s.pid}/`))) return new Response('Sem permissão', { status: 403 });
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
