import { getSession } from '@/lib/auth';
import { ok, fail } from '@/lib/util';
import { koboConf, koboForms, koboData, flat, columns, anexos } from '@/lib/kobo';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

const q = v => { const s = String(v ?? ''); return /[",\n;]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };

// GET /api/admin/kobo              -> lista de formulários
// GET /api/admin/kobo?f=<uid>      -> submissões do formulário (JSON)
// GET /api/admin/kobo?f=<uid>&csv=1 -> submissões em CSV
export async function GET(req) {
  const s = await getSession();
  if (s?.role !== 'admin') return fail('Sem permissão', 403);
  const { token, server } = koboConf();
  if (!token) return ok({ configurado: false });
  const p = new URL(req.url).searchParams, f = p.get('f');
  try {
    if (!f) {
      const forms = await koboForms();
      return ok({ configurado: true, servidor: server, padrao: (process.env.KOBO_FORM || process.env.KOBO_SYNC_FORM || 'aoKXQn95Jq8ythxjATfnPn').trim(), forms });
    }
    const raw = await koboData(f), rows = raw.map(flat);
    const cols = columns(rows);
    if (p.get('csv')) {
      const csv = String.fromCharCode(0xFEFF) + [cols, ...rows.map(r => cols.map(c => r[c]))].map(r => r.map(q).join(',')).join('\r\n');
      return new Response(csv, { headers: { 'content-type': 'text/csv; charset=utf-8', 'content-disposition': `attachment; filename="kobo_${f}_${new Date().toISOString().slice(0, 10)}.csv"` } });
    }
    return ok({ configurado: true, total: rows.length, cols, rows: rows.slice(-300).reverse(), anexos: raw.slice(-300).reverse().map(anexos) });
  } catch (e) {
    return fail(e.message || 'Falha ao ligar ao Kobo.', 502);
  }
}
