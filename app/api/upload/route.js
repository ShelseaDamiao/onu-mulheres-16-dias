import { handleUpload } from '@vercel/blob/client';
import { del } from '@vercel/blob';
import { sql, ensure } from '@/lib/db';
import { getSession } from '@/lib/auth';
import { ok, fail, isBlobUrl } from '@/lib/util';
import { isDbRef, dbId, infoFicheiro } from '@/lib/ficheiros';

// Gera o token para o navegador enviar o ficheiro directamente para o Vercel Blob.
export async function POST(req) {
  const body = await req.json();
  try {
    const json = await handleUpload({
      body, request: req,
      onBeforeGenerateToken: async (pathname, clientPayload) => {
        const s = await getSession();
        if (!s || s.role !== 'p') throw new Error('Sem sessão');
        if (!pathname.startsWith(`evid/${s.pid}/`)) throw new Error('Caminho inválido');
        return {
          allowedContentTypes: ['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif', 'application/pdf', 'video/mp4', 'video/webm', 'video/quicktime', 'audio/mpeg', 'audio/mp4', 'audio/ogg', 'audio/wav'],
          maximumSizeInBytes: 100 * 1024 * 1024,
          addRandomSuffix: true,
        };
      },
    });
    return ok(json);
  } catch (e) {
    return fail(e.message || 'Falha no carregamento', 400);
  }
}

// Remove uma evidência que pertence a uma actividade do próprio participante.
export async function DELETE(req) {
  const s = await getSession();
  if (!s || s.role !== 'p') return fail('Sem sessão', 401);
  const { url, actId } = await req.json().catch(() => ({}));
  if (isDbRef(url)) {
    const f = await infoFicheiro(dbId(url));
    if (f && f.pid !== s.pid) return fail('Sem permissão.', 403);
    if (f) await sql()`DELETE FROM ficheiros WHERE id = ${f.id}`;
    return ok({ ok: true });
  }
  if (!isBlobUrl(url)) return fail('Ficheiro inválido.');
  if (!new URL(url).pathname.startsWith(`/evid/${s.pid}/`)) return fail('Sem permissão.', 403);
  await ensure();
  if (actId) {
    const [a] = await sql()`SELECT participant_id FROM activities WHERE id = ${actId}`;
    if (a && a.participant_id !== s.pid) return fail('Sem permissão.', 403);
  }
  await del(url).catch(() => {});
  return ok({ ok: true });
}
