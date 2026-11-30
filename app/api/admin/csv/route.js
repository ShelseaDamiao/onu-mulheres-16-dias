import { sql, ensure } from '@/lib/db';
import { getSession } from '@/lib/auth';
import { xlsx } from '@/lib/xlsx';

const NOMES = { A: 'Mobilização comunitária (activista / líder sentinela)', B: 'Jornalista / Comunicador(a)', C: 'Influenciador(a) digital / criador(a) de conteúdos' };
const sim = v => (v ? 'Sim' : 'Não');
const q = v => { const s = String(v ?? ''); return /[",\n;]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };

export async function GET(req) {
  const s = await getSession();
  if (s?.role !== 'admin') return new Response('Sem permissão', { status: 403 });
  await ensure();
  const u = new URL(req.url), t = u.searchParams.get('t'), origin = u.origin;
  const db = sql();
  let rows;
  if (t === 'ppl') {
    const ppl = await db`SELECT p.*, (SELECT count(*) FROM activities a WHERE a.participant_id = p.id) AS n,
      (SELECT count(*) FROM activities a WHERE a.participant_id = p.id AND a.dados->>'estado' = 'Realizada') AS nr FROM participants p ORDER BY nome`;
    rows = [['Nome', 'Grupo', 'Organização', 'Telefone', 'E-mail', 'WhatsApp', 'Província', 'Distrito', 'Registado em', 'Planificadas', 'Realizadas'],
      ...ppl.map(p => [p.nome, NOMES[p.grupo], p.org, p.contacto, p.email, p.whatsapp, p.prov, p.dist, new Date(p.criado).toISOString().slice(0, 10), Number(p.n), Number(p.nr)])];
  } else {
    const acts = await db`SELECT a.*, p.nome, p.grupo, p.org, p.contacto, p.email, p.whatsapp FROM activities a JOIN participants p ON p.id = a.participant_id`;
    rows = [['Data', 'Início', 'Fim', 'Participante', 'Grupo', 'Organização', 'Telefone', 'E-mail', 'WhatsApp', 'Tipo', 'Título', 'Em grupo', 'Membros do grupo', 'Local', 'Distrito', 'Província', 'Público-alvo', 'Esperado', 'Produtos previstos', 'Guião / mensagens', 'Estado',
      'Mulheres', 'Homens', 'Raparigas', 'Rapazes', 'Pedidos de ajuda encaminhados', 'Materiais', 'Órgão', 'Emissão', 'Audiência', 'Visualizações', 'Alcance', 'Interacções', 'Partilhas',
      'Relato', 'Questões / percepções', 'Lições', 'Colaboração', 'Links', 'Consentimento', 'Validação prévia', 'Evidências (links)', 'Validação', 'Comentário']];
    acts.sort((x, y) => ((x.dados.data || '') + (x.dados.ini || '')).localeCompare((y.dados.data || '') + (y.dados.ini || '')));
    for (const x of acts) {
      const a = x.dados, r = a.r || {};
      rows.push([a.data, a.ini, a.fim, x.nome, NOMES[x.grupo], x.org, x.contacto, x.email, x.whatsapp, a.tipo, a.titulo, a.emgrupo ? 'Sim' : 'Não', (a.membros || []).map(m => m.nome).join('; '), a.local, a.dist, a.prov, a.publico, a.esperado, a.prod, a.guiao, a.estado,
        r.m, r.h, r.rp, r.ro, r.enc, r.mat, r.meio, r.emi, r.aud, r.views, r.alc, r.int, r.part, r.desc, r.qst, r.lic, r.colab, r.links, a.estado === 'Realizada' ? sim(r.cons) : '', a.estado === 'Realizada' && x.grupo !== 'A' ? sim(r.valp) : '',
        (a.ev || []).map(e => origin + '/api/file?u=' + encodeURIComponent(e.url)).join(' '), x.validacao, x.nota_val]);
    }
  }
  const name = t === 'ppl' ? 'participantes' : 'actividades', dia = new Date().toISOString().slice(0, 10);
  // Por omissão: Excel (.xlsx). Com ?fmt=csv continua a sair em CSV.
  if (u.searchParams.get('fmt') === 'csv') {
    const csv = '\uFEFF' + rows.map(r => r.map(q).join(',')).join('\r\n');
    return new Response(csv, { headers: { 'content-type': 'text/csv; charset=utf-8', 'content-disposition': `attachment; filename="16dias_${name}_${dia}.csv"` } });
  }
  const buf = xlsx(rows, t === 'ppl' ? 'Participantes' : 'Actividades');
  return new Response(buf, { headers: { 'content-type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'content-disposition': `attachment; filename="16dias_${name}_${dia}.xlsx"` } });
}
