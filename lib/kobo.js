// Ligação ao KoboToolbox (API v2). O token fica só no servidor, na variável KOBO_TOKEN.
export function koboConf() {
  const token = (process.env.KOBO_TOKEN || '').trim();
  let server = (process.env.KOBO_SERVER || 'https://kf.kobotoolbox.org').trim().replace(/\/+$/, '');
  if (!/^https:\/\//.test(server)) server = 'https://' + server.replace(/^https?:\/\//, '');
  return { token, server };
}

async function kget(url, token) {
  const r = await fetch(url, { headers: { Authorization: `Token ${token}`, Accept: 'application/json' }, cache: 'no-store' });
  if (r.status === 401 || r.status === 403) throw new Error('O Kobo recusou o token. Confirme KOBO_TOKEN e KOBO_SERVER.');
  if (!r.ok) throw new Error(`Erro do Kobo (${r.status}).`);
  return r.json();
}

// Formulários (projectos) da conta.
export async function koboForms() {
  const { token, server } = koboConf();
  const out = [];
  let next = `${server}/api/v2/assets/?format=json&asset_type=survey&limit=200`;
  while (next && out.length < 1000) {
    const d = await kget(next, token);
    for (const a of d.results || []) {
      out.push({ uid: a.uid, nome: a.name || a.uid, n: a.deployment__submission_count ?? 0, publicado: !!a.has_deployment, alterado: a.date_modified });
    }
    next = d.next;
  }
  return out.sort((x, y) => String(y.alterado).localeCompare(String(x.alterado)));
}

// Submissões de um formulário (com paginação).
export async function koboData(uid, max = 30000) {
  if (!/^[A-Za-z0-9]{6,40}$/.test(uid)) throw new Error('Formulário inválido.');
  const { token, server } = koboConf();
  const rows = [];
  let next = `${server}/api/v2/assets/${uid}/data/?format=json&limit=1000`;
  while (next && rows.length < max) {
    const d = await kget(next, token);
    rows.push(...(d.results || []));
    next = d.next;
  }
  return rows;
}

// Achata uma submissão: grupos "g/campo" ficam "campo"; listas (repetições, anexos) ficam como contagem.
const SISTEMA = /^(_id|_uuid|_status|_tags|_notes|_geolocation|_validation_status|_xform_id_string|_bamboo_dataset_id|_submitted_by|formhub\/uuid|meta\/instanceID|meta\/rootUuid|meta\/deprecatedID|__version__|_version_)$/;
export function flat(sub) {
  const o = {};
  for (const [k, v] of Object.entries(sub)) {
    if (SISTEMA.test(k)) continue;
    const key = k === '_submission_time' ? 'Submetido em' : k === '_attachments' ? 'Anexos' : k.split('/').pop();
    o[key] = Array.isArray(v) ? v.length : v && typeof v === 'object' ? JSON.stringify(v) : v;
  }
  return o;
}

export function columns(rows) {
  const seen = new Map();
  for (const r of rows) for (const k of Object.keys(r)) if (!seen.has(k)) seen.set(k, seen.size);
  return [...seen.keys()];
}

// Anexos (fotos, áudio, vídeo) de uma submissão: o painel abre-os através do servidor.
export function anexos(sub) {
  const l = Array.isArray(sub?._attachments) ? sub._attachments : [];
  return l.filter(a => a && !a.is_deleted && (a.download_url || a.download_large_url)).slice(0, 30).map(a => ({
    u: a.download_url || a.download_large_url,
    s: a.download_small_url || a.download_medium_url || '',
    t: String(a.mimetype || ''),
    n: String(a.media_file_basename || String(a.filename || '').split('/').pop() || 'anexo').slice(0, 120),
  }));
}
