import { NextResponse } from 'next/server';

export const GRUPOS = ['A', 'B', 'C'];
// Agência das Nações Unidas responsável por cada voluntário.
export const AGENCIAS = ['ONU Mulheres', 'PNUD', 'UNFPA', 'UNESCO', 'OMS', 'Outra'];
export const PROV = ['Cidade de Maputo', 'Maputo Província', 'Gaza', 'Inhambane', 'Sofala', 'Manica', 'Tete', 'Zambézia', 'Nampula', 'Cabo Delgado', 'Niassa', 'Nacional / Online'];
export const ESTADOS = ['Planificada', 'Realizada', 'Adiada', 'Cancelada'];
export const VAL = ['Por validar', 'Validada', 'Pedido de esclarecimento', 'Não aceite'];

export const ok = (data, init) => NextResponse.json(data, init);
export const fail = (erro, status = 400) => NextResponse.json({ erro }, { status });

export function str(v, max = 300) { return String(v ?? '').trim().slice(0, max); }
export function int(v) { const n = Math.floor(Number(v)); return Number.isFinite(n) && n > 0 ? Math.min(n, 1e9) : 0; }
export function normContacto(v) { return str(v, 120).toLowerCase().replace(/\s+/g, ''); }
// Telefone: só dígitos; números moçambicanos de 9 dígitos (8x...) recebem o indicativo 258.
export function normTel(v) {
  const d = String(v ?? '').replace(/\D/g, '').replace(/^00/, '');
  return /^8\d{8}$/.test(d) ? '258' + d : d;
}
export function normEmail(v) {
  const e = str(v, 160).toLowerCase().replace(/\s+/g, '');
  return /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e) ? e : '';
}
export function newId(prefix = '') { return prefix + crypto.randomUUID().replace(/-/g, '').slice(0, 20); }

const isBlobUrl = u => typeof u === 'string' && /^https:\/\/[a-z0-9.-]+\.blob\.vercel-storage\.com\//i.test(u);
export { isBlobUrl };
// Evidência válida: Vercel Blob (antigas) ou ficheiro na base de dados ("db:<id>").
const isEvRef = u => isBlobUrl(u) || (typeof u === 'string' && /^db:f[a-f0-9]{20}$/.test(u));

// Limpa os dados de uma actividade vindos do navegador.
export function cleanActivity(a) {
  const r = a?.r || {};
  const num = ['m', 'h', 'rp', 'ro', 'enc', 'mat', 'aud', 'conv', 'views', 'alc', 'int', 'part'];
  const rr = {};
  for (const k of num) if (r[k] !== undefined && r[k] !== '') rr[k] = int(r[k]);
  for (const k of ['meio', 'emi']) if (r[k]) rr[k] = str(r[k], 200);
  for (const k of ['desc', 'qst', 'lic', 'links']) if (r[k]) rr[k] = str(r[k], 5000);
  if (r.colab) rr.colab = str(r.colab, 500);
  for (const k of ['cons', 'valp']) if (r[k] === true) rr[k] = true;
  const ev = Array.isArray(a?.ev) ? a.ev.filter(e => isEvRef(e?.url)).slice(0, 60).map(e => ({
    url: e.url, k: ['lista', 'foto', 'captura', 'media', 'outro'].includes(e.k) ? e.k : 'outro',
    type: str(e.type, 80), nome: str(e.nome, 120), em: str(e.em, 40),
    ...(isEvRef(e.th) ? { th: e.th } : {}),
  })) : [];
  const d = str(a?.data, 10);
  // Relatar ou carregar evidências marca a actividade como realizada (excepto se foi cancelada).
  let estado = ESTADOS.includes(a?.estado) ? a.estado : 'Planificada';
  const relatou = ev.length > 0 || ['desc', 'qst', 'lic', 'links', 'meio'].some(k => rr[k]) || num.some(k => rr[k] > 0);
  if (relatou && ['Planificada', 'Adiada'].includes(estado)) estado = 'Realizada';
  return {
    tipo: str(a?.tipo, 120), titulo: str(a?.titulo, 200), local: str(a?.local, 200),
    prov: PROV.includes(a?.prov) ? a.prov : '', dist: str(a?.dist, 120),
    data: /^\d{4}-\d{2}-\d{2}$/.test(d) ? d : '', ini: /^\d{2}:\d{2}$/.test(a?.ini) ? a.ini : '', fim: /^\d{2}:\d{2}$/.test(a?.fim) ? a.fim : '',
    publico: str(a?.publico, 200), esperado: int(a?.esperado), parc: str(a?.parc, 300), prod: str(a?.prod, 300), guiao: str(a?.guiao, 3000),
    estado,
    emgrupo: a?.emgrupo === true,
    membros: a?.emgrupo === true && Array.isArray(a?.membros) ? [...new Set(a.membros.map(m => str(m?.id ?? m, 40)).filter(Boolean))].slice(0, 40) : [],
    r: rr, ev, criado: str(a?.criado, 40), reportado: str(a?.reportado, 40),
  };
}

export function publicProfile(p) {
  return { id: p.id, nome: p.nome, grupo: p.grupo, org: p.org, cont: p.contacto, email: p.email || '', wa: p.whatsapp || '', prov: p.prov, dist: p.dist, ag: p.agencia || '', tor: p.tor, criado: p.criado };
}
