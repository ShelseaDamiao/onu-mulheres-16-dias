import { getSession } from '@/lib/auth';
import { ok, fail } from '@/lib/util';
import { koboConf } from '@/lib/kobo';
import { estadoSync, syncPendentes, testeKobo } from '@/lib/koboSync';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

// GET  -> estado do envio automático para o Kobo
// POST { tudo?: true } -> envia as actividades em falta (ou todas)
// POST { teste: true } -> envia uma submissão de teste e apaga-a
export async function GET() {
  const s = await getSession();
  if (s?.role !== 'admin') return fail('Sem permissão', 403);
  if (!koboConf().token) return ok({ configurado: false });
  return ok({ configurado: true, ...(await estadoSync()) });
}

export async function POST(req) {
  const s = await getSession();
  if (s?.role !== 'admin') return fail('Sem permissão', 403);
  if (!koboConf().token) return fail('O Kobo ainda não está ligado.');
  const b = await req.json().catch(() => ({}));
  try {
    if (b.teste) return ok(await testeKobo());
    return ok(await syncPendentes({ tudo: !!b.tudo }));
  } catch (e) {
    return fail(e.message || 'Falha ao enviar para o Kobo.', 502);
  }
}
