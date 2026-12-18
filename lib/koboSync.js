import { get } from '@vercel/blob';
import { sql, ensure } from '@/lib/db';
import { koboConf } from '@/lib/kobo';
import { isDbRef, dbId, lerFicheiro, infoFicheiro } from '@/lib/ficheiros';

// Envio automático das actividades da plataforma para o formulário Kobo (cópia sempre actualizada).
// Cada actividade é uma submissão; quando muda, a submissão anterior é substituída (deprecatedID).
export const koboSyncForm = () => (process.env.KOBO_SYNC_FORM || process.env.KOBO_FORM || 'aoKXQn95Jq8ythxjATfnPn').trim();

const GRUPO = { A: 'activista', B: 'jornalista', C: 'influenciador' };
const EVK = { lista: 'Lista de presença', foto: 'Fotografia', captura: 'Captura de ecrã (métricas)', media: 'Áudio / vídeo / PDF da peça', outro: 'Outro documento' };
const MAX_FICHEIRO = 25 * 1024 * 1024, MAX_TOTAL = 60 * 1024 * 1024;

function kcServer(server) {
  if (process.env.KOBO_KC_SERVER) return process.env.KOBO_KC_SERVER.trim().replace(/\/+$/, '');
  const h = new URL(server).hostname;
  if (h === 'kf.kobotoolbox.org') return 'https://kc.kobotoolbox.org';
  if (h === 'eu.kobotoolbox.org') return 'https://kc-eu.kobotoolbox.org';
  if (h.startsWith('kobo.')) return server.replace('//kobo.', '//kc.');
  return server;
}

let meta = null;
async function formMeta(fresco) {
  const { token, server } = koboConf(), uid = koboSyncForm();
  if (!fresco && meta && meta.uid === uid && Date.now() - meta.t < 10 * 60e3) return meta;
  const r = await fetch(`${server}/api/v2/assets/${uid}/?format=json`, { headers: { Authorization: `Token ${token}`, Accept: 'application/json' }, cache: 'no-store' });
  if (r.status === 401 || r.status === 403) throw new Error('O Kobo recusou o token.');
  if (!r.ok) throw new Error(`Formulário Kobo ${uid} não encontrado (${r.status}).`);
  const a = await r.json();
  if (!a.has_deployment || !a.deployed_version_id) throw new Error('O formulário Kobo não está publicado.');
  const campos = new Set();
  for (const q of a.content?.survey || []) if (q.name || q.$autoname) campos.add(q.name || q.$autoname);
  meta = { uid, t: Date.now(), versao: a.deployed_version_id, uuid: a.deployment__uuid || '', campos };
  return meta;
}

const n = v => { const k = Number(v); return Number.isFinite(k) && k > 0 ? k : 0; };
const links = a => String(a.r?.links || '').split(/\s+/).filter(u => /^https?:\/\//.test(u));
const cnt = (a, k) => (a.ev || []).filter(e => e.k === k).length;
function completo(g, a) {
  // Qualquer relato (texto, links ou números) ou evidência carregada conta como relatado.
  const r = a.r || {};
  return !!((a.ev || []).length || ['desc', 'qst', 'lic', 'links', 'meio'].some(k => r[k]) || ['m', 'h', 'rp', 'ro', 'enc', 'mat', 'aud', 'conv', 'views', 'alc', 'int', 'part'].some(k => n(r[k]) > 0));
}
function situacao(g, a) {
  const e = a.estado || 'Planificada';
  if (e === 'Cancelada' || e === 'Adiada') return e;
  if (e === 'Realizada') return completo(g, a) ? 'Relatada' : 'Realizada · sem relato';
  if (a.data && a.data < new Date().toISOString().slice(0, 10)) return 'Por reportar';
  return 'Planificada';
}
const x = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' }[c]));
const el = (k, v) => `<${k}>${x(v)}</${k}>`;

async function montar(row, m, iid, deprecated, comFicheiros = true) {
  const a = row.dados || {}, r = a.r || {}, g = row.grupo;
  const f = {
    data: /^\d{4}-\d{2}-\d{2}$/.test(a.data || '') ? a.data : '', hora_inicio: a.ini, hora_fim: a.fim,
    nome: row.nome, grupo: GRUPO[g] || '', titulo: a.titulo, tipo: a.tipo, provincia: a.prov, distrito: a.dist, local: a.local,
    situacao: situacao(g, a), estado: a.estado || 'Planificada', validacao: row.validacao || 'Por validar',
    total_presencial: g === 'A' ? n(r.m) + n(r.h) + n(r.rp) + n(r.ro) : '', audiencia: r.aud, visualizacoes: r.views,
    mulheres: r.m, homens: r.h, raparigas: r.rp, rapazes: r.ro, casos_encaminhados: r.enc, materiais: r.mat,
    orgao: r.meio, emissao: r.emi, convidados: r.conv, alcance: r.alc, interaccoes: r.int, partilhas: r.part,
    o_que_foi_feito: r.desc, questoes_publico: r.qst, licoes: r.lic, links: r.links,
    publico: a.publico, esperado: a.esperado || '', parceiros: a.parc,
    evidencias_completas: completo(g, a) ? 'sim' : 'nao', n_evidencias: (a.ev || []).length,
    nota_validacao: row.nota_val, contacto: row.contacto, email: row.email, whatsapp: row.whatsapp, org: row.org,
    criado: a.criado, reportado: a.reportado, id_actividade: row.id, id_participante: row.pid,
  };
  let total = 0;
  const ficheiros = [], evs = [], naoEnviados = [];
  for (const [i, e] of (a.ev || []).entries()) {
    let orig = e.nome || 'ficheiro';
    try { orig = e.nome || decodeURIComponent(new URL(e.url).pathname.split('/').pop()); } catch {}
    const nome = `${String(i + 1).padStart(2, '0')}_${orig.normalize('NFD').replace(/[^\w.\-]+/g, '_')}`.slice(0, 100);
    const img = /^image\//.test(e.type || '');
    let enviado = false;
    if (comFicheiros) {
      try {
        if (isDbRef(e.url)) {
          const inf = await infoFicheiro(dbId(e.url));
          if (inf && inf.tam <= MAX_FICHEIRO && total + inf.tam <= MAX_TOTAL) {
            const r = await lerFicheiro(inf.id);
            if (r) { total += r.buf.length; ficheiros.push({ nome, blob: new Blob([r.buf], { type: inf.tipo }) }); enviado = true; }
          }
          throw 0; // já tratado: salta a leitura do Vercel Blob
        }
        const b = await get(e.url, { access: 'private' });
        const tam = Number(b?.blob?.size) || 0;
        if (b?.stream && tam <= MAX_FICHEIRO && total + tam <= MAX_TOTAL) {
          const blob = await new Response(b.stream).blob();
          if (blob.size <= MAX_FICHEIRO && total + blob.size <= MAX_TOTAL) {
            total += blob.size;
            ficheiros.push({ nome, blob: new Blob([blob], { type: e.type || b.blob?.contentType || 'application/octet-stream' }) });
            enviado = true;
          }
        } else b?.stream?.cancel?.().catch?.(() => {});
      } catch {}
    }
    if (!enviado) naoEnviados.push(orig);
    evs.push({ tipo: EVK[e.k] || e.k || '', nome: orig, ficheiro: enviado ? nome : '', img });
  }
  f.evidencias_nao_enviadas = naoEnviados.join('; ');
  let xml = `<?xml version="1.0" encoding="UTF-8"?><${m.uid} id="${m.uid}" version="${x(m.versao)}">`;
  if (m.uuid) xml += `<formhub><uuid>${x(m.uuid)}</uuid></formhub>`;
  for (const [k, v] of Object.entries(f)) if (!m.campos.size || m.campos.has(k)) xml += el(k, v ?? '');
  for (const e of evs) xml += `<evidencias>${el('ev_tipo', e.tipo)}${el('ev_nome', e.nome)}${el('ev_imagem', e.img ? e.ficheiro : '')}${el('ev_ficheiro', e.img ? '' : e.ficheiro)}</evidencias>`;
  xml += `${el('__version__', m.versao)}<meta>${el('instanceID', iid)}${deprecated ? el('deprecatedID', deprecated) : ''}</meta></${m.uid}>`;
  return { xml, ficheiros, naoEnviados };
}

async function enviar(server, token, xml, ficheiros) {
  const fd = new FormData();
  fd.append('xml_submission_file', new Blob([xml], { type: 'text/xml' }), 'submission.xml');
  for (const f of ficheiros) fd.append(f.nome, f.blob, f.nome);
  const r = await fetch(`${kcServer(server)}/submission`, { method: 'POST', headers: { Authorization: `Token ${token}`, 'X-OpenRosa-Version': '1.0' }, body: fd, cache: 'no-store' });
  if (r.status === 201 || r.status === 202) return;
  const t = await r.text().catch(() => '');
  const msg = ((t.match(/<text[^>]*>([^<]*)</) || [])[1] || t.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ')).trim().slice(0, 160);
  throw new Error(`O Kobo recusou o envio (${r.status})${msg ? ': ' + msg : ''}`);
}

// Envia (ou actualiza) uma actividade no Kobo. Nunca lança erro: regista-o na actividade.
export async function syncActivity(id) {
  const { token, server } = koboConf();
  if (!token) return { ok: false, motivo: 'O Kobo não está ligado.' };
  await ensure();
  const q = sql();
  const [lock] = await q`UPDATE activities SET kobo_lock = now() WHERE id = ${id} AND (kobo_lock IS NULL OR kobo_lock < now() - interval '3 minutes') RETURNING id`;
  if (!lock) return { ok: false, motivo: 'Envio já em curso.' };
  let res = { ok: true };
  try {
    for (let volta = 0; volta < 3; volta++) {
      const [row] = await q`SELECT a.id, a.dados, a.validacao, a.nota_val, a.actualizado::text AS act, a.kobo_iid, (a.kobo_em IS NOT NULL AND a.kobo_em >= a.actualizado) AS em_dia,
        p.id AS pid, p.nome, p.grupo, p.org, p.contacto, p.email, p.whatsapp FROM activities a JOIN participants p ON p.id = a.participant_id WHERE a.id = ${id}`;
      if (!row) return { ok: false, motivo: 'A actividade já não existe.' };
      if (row.em_dia) break;
      try {
        const m = await formMeta(volta > 0);
        const iid = 'uuid:' + crypto.randomUUID();
        // Sem anexos: reenviar todas as fotos a cada alteração gastava muita transferência (limite da Vercel).
        // No Kobo ficam os dados e a lista de evidências; as fotos vêem-se na plataforma.
        const { xml, ficheiros, naoEnviados } = await montar(row, m, iid, row.kobo_iid, false);
        await enviar(server, token, xml, ficheiros);
        await q`UPDATE activities SET kobo_iid = ${iid}, kobo_em = ${row.act}::timestamptz, kobo_erro = NULL WHERE id = ${id}`;
        res = { ok: true, naoEnviados };
      } catch (e) {
        const motivo = String(e?.message || e).slice(0, 300);
        await q`UPDATE activities SET kobo_erro = ${motivo}, kobo_em = NULL WHERE id = ${id}`.catch(() => {});
        return { ok: false, motivo };
      }
    }
    return res;
  } finally {
    await q`UPDATE activities SET kobo_lock = NULL WHERE id = ${id}`.catch(() => {});
  }
}

// Apaga do Kobo a submissão de uma actividade eliminada na plataforma.
export async function koboApagar(iid) {
  const { token, server } = koboConf();
  if (!iid || !token) return 0;
  const uid = koboSyncForm(), H = { Authorization: `Token ${token}`, Accept: 'application/json' };
  const query = encodeURIComponent(JSON.stringify({ 'meta/instanceID': iid }));
  const d = await fetch(`${server}/api/v2/assets/${uid}/data/?format=json&query=${query}&fields=${encodeURIComponent('["_id"]')}`, { headers: H, cache: 'no-store' }).then(r => (r.ok ? r.json() : null)).catch(() => null);
  let n = 0;
  for (const s of d?.results || []) {
    const r = await fetch(`${server}/api/v2/assets/${uid}/data/${s._id}/`, { method: 'DELETE', headers: H }).catch(() => null);
    if (r && r.status < 300) n++;
  }
  return n;
}

export async function estadoSync() {
  await ensure();
  const [c] = await sql()`SELECT count(*)::int AS total,
    count(*) FILTER (WHERE kobo_em IS NOT NULL AND kobo_em >= actualizado)::int AS enviados,
    count(*) FILTER (WHERE kobo_erro IS NOT NULL)::int AS com_erro,
    max(kobo_erro) AS ultimo_erro FROM activities`;
  return { total: c.total, enviados: c.enviados, restam: c.total - c.enviados, com_erro: c.com_erro, ultimoErro: c.ultimo_erro || '', formulario: koboSyncForm() };
}

// Envia as actividades em falta (ou todas, com tudo=true), dentro do tempo disponível.
export async function syncPendentes({ tudo = false, ms = 45000 } = {}) {
  await ensure();
  const q = sql(), ate = Date.now() + ms;
  if (tudo) await q`UPDATE activities SET kobo_em = NULL`;
  const ids = await q`SELECT id FROM activities WHERE kobo_em IS NULL OR kobo_em < actualizado ORDER BY actualizado`;
  let feitos = 0, erros = 0;
  for (const { id } of ids) {
    if (Date.now() > ate) break;
    const r = await syncActivity(id);
    if (r.ok) feitos++; else erros++;
  }
  return { feitos, erros, ...(await estadoSync()) };
}

// Teste da ligação: envia uma submissão de teste e apaga-a logo a seguir.
export async function testeKobo() {
  const { token, server } = koboConf();
  if (!token) throw new Error('O Kobo não está ligado.');
  const m = await formMeta(true);
  const iid = 'uuid:' + crypto.randomUUID();
  const row = { id: 'teste', pid: 'teste', nome: 'TESTE DE LIGAÇÃO (apagado automaticamente)', grupo: 'A', dados: { titulo: 'Teste', estado: 'Planificada', ev: [] } };
  const { xml } = await montar(row, m, iid, '', false);
  await enviar(server, token, xml, []);
  let apagados = 0;
  for (let i = 0; i < 4 && !apagados; i++) { await new Promise(r => setTimeout(r, 1500)); apagados = await koboApagar(iid); }
  return { ok: true, envio: `${kcServer(server)}/submission`, formulario: m.uid, apagados };
}
