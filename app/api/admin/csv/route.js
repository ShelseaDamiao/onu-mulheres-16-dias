import { sql, ensure } from '@/lib/db';
import { getSession } from '@/lib/auth';
import { xlsx } from '@/lib/xlsx';

const NOMES = { A: 'Mobilização comunitária (activista / líder sentinela)', B: 'Jornalista / Comunicador(a)', C: 'Influenciador(a) digital / criador(a) de conteúdos' };
const NOMES_EN = { A: 'Community mobilisation (activist / sentinel leader)', B: 'Journalist / Communicator', C: 'Digital influencer / content creator' };
const sim = v => (v ? 'Sim' : 'Não');
// Versão em inglês britânico (?lang=en): cabeçalhos e valores fixos traduzidos; o conteúdo dos voluntários fica como está.
const EN = {
  'Nome': 'Name', 'Grupo': 'Group', 'Organização': 'Organisation', 'Telefone': 'Phone', 'E-mail': 'E-mail', 'WhatsApp': 'WhatsApp', 'Província': 'Province', 'Distrito': 'District',
  'Registado em': 'Registered on', 'Planificadas': 'Planned', 'Realizadas': 'Completed', 'Data': 'Date', 'Início': 'Start', 'Fim': 'End', 'Participante': 'Participant', 'Tipo': 'Type',
  'Título': 'Title', 'Em grupo': 'Group activity', 'Membros do grupo': 'Group members', 'Local': 'Location', 'Público-alvo': 'Target audience', 'Esperado': 'Expected',
  'Produtos previstos': 'Planned outputs', 'Guião / mensagens': 'Script / messages', 'Estado': 'Status', 'Mulheres': 'Women', 'Homens': 'Men', 'Raparigas': 'Girls', 'Rapazes': 'Boys',
  'Pedidos de ajuda encaminhados': 'Requests for help referred', 'Materiais': 'Materials', 'Órgão': 'Media outlet', 'Emissão': 'Broadcast', 'Audiência': 'Audience',
  'Visualizações': 'Views', 'Alcance': 'Reach', 'Interacções': 'Interactions', 'Partilhas': 'Shares', 'Relato': 'Report', 'Questões / percepções': 'Questions / perceptions',
  'Lições': 'Lessons', 'Colaboração': 'Collaboration', 'Links': 'Links', 'Consentimento': 'Consent', 'Validação prévia': 'Prior validation', 'Evidências (links)': 'Evidence (links)',
  'Validação': 'Validation', 'Comentário': 'Comment', 'Agência responsável': 'Responsible agency',
  'ONU Mulheres': 'UN Women', 'PNUD': 'UNDP', 'OMS': 'WHO', 'Outra': 'Other',
  'Sim': 'Yes', 'Não': 'No', 'Planificada': 'Planned', 'Realizada': 'Completed', 'Adiada': 'Postponed', 'Cancelada': 'Cancelled',
  'Por validar': 'Awaiting validation', 'Validada': 'Validated', 'Pedido de esclarecimento': 'Clarification requested', 'Não aceite': 'Not accepted',
  'Cidade de Maputo': 'Maputo City', 'Maputo Província': 'Maputo Province', 'Zambézia': 'Zambezia', 'Nacional / Online': 'National / Online',
  'Sessão interpessoal no bairro / comunidade': 'Interpersonal session in the neighbourhood / community', 'Roda de conversa comunitária': 'Community talk circle', 'Sessão em mercado': 'Market session',
  'Sessão em paragem de chapa / terminal': 'Session at a minibus stop / terminal', 'Acção em feira ou outro local de aglomeração': 'Action at a fair or other crowded place',
  'Sessão em universidade / escola': 'University / school session', 'Sessão em igreja / mesquita': 'Church / mosque session', 'Distribuição de materiais informativos': 'Distribution of information materials',
  'Podcast / conversa gravada': 'Podcast / recorded conversation', 'Mobilização para evento da campanha': 'Mobilisation for a campaign event', 'Programa de rádio': 'Radio programme',
  'Debate (rádio, TV ou presencial)': 'Debate (radio, TV or in person)', 'Debate nas redes sociais / plataformas digitais': 'Debate on social media / digital platforms',
  'Live / podcast / entrevista': 'Live / podcast / interview', 'Programa temático de TV': 'Themed TV programme', 'Vídeo / reportagem': 'Video / feature report', 'Artigo / peça escrita': 'Article / written piece',
  'Divulgação e amplificação de evento ou mensagem': 'Promotion and amplification of an event or message', 'Cobertura de evento': 'Event coverage', 'Participação em acção comunitária': 'Participation in a community action',
  'Publicação própria (vídeo / reel)': 'Own post (video / reel)', 'Live / transmissão': 'Live / stream', 'Série de stories / publicações': 'Series of stories / posts', 'Participação em Orange Talk': 'Participation in an Orange Talk',
  'Amplificação de Orange Talk': 'Amplification of an Orange Talk', 'Participação em evento': 'Participation in an event', 'Participação em sessão comunitária': 'Participation in a community session', 'Podcast / conversa digital': 'Podcast / digital conversation',
};
const q = v => { const s = String(v ?? ''); return /[",\n;]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };

export async function GET(req) {
  const s = await getSession();
  if (s?.role !== 'admin') return new Response('Sem permissão', { status: 403 });
  await ensure();
  const u = new URL(req.url), t = u.searchParams.get('t'), origin = u.origin, en = u.searchParams.get('lang') === 'en';
  const db = sql();
  let rows;
  if (t === 'ppl') {
    const ppl = await db`SELECT p.*, (SELECT count(*) FROM activities a WHERE a.participant_id = p.id) AS n,
      (SELECT count(*) FROM activities a WHERE a.participant_id = p.id AND a.dados->>'estado' = 'Realizada') AS nr FROM participants p ORDER BY nome`;
    rows = [['Nome', 'Agência responsável', 'Grupo', 'Organização', 'Telefone', 'E-mail', 'WhatsApp', 'Província', 'Distrito', 'Registado em', 'Planificadas', 'Realizadas'],
      ...ppl.map(p => [p.nome, p.agencia || '', NOMES[p.grupo], p.org, p.contacto, p.email, p.whatsapp, p.prov, p.dist, new Date(p.criado).toISOString().slice(0, 10), Number(p.n), Number(p.nr)])];
  } else {
    const acts = await db`SELECT a.*, p.nome, p.agencia, p.grupo, p.org, p.contacto, p.email, p.whatsapp FROM activities a JOIN participants p ON p.id = a.participant_id`;
    rows = [['Data', 'Início', 'Fim', 'Participante', 'Agência responsável', 'Grupo', 'Organização', 'Telefone', 'E-mail', 'WhatsApp', 'Tipo', 'Título', 'Em grupo', 'Membros do grupo', 'Local', 'Distrito', 'Província', 'Público-alvo', 'Esperado', 'Produtos previstos', 'Guião / mensagens', 'Estado',
      'Mulheres', 'Homens', 'Raparigas', 'Rapazes', 'Pedidos de ajuda encaminhados', 'Materiais', 'Órgão', 'Emissão', 'Audiência', 'Visualizações', 'Alcance', 'Interacções', 'Partilhas',
      'Relato', 'Questões / percepções', 'Lições', 'Colaboração', 'Links', 'Consentimento', 'Validação prévia', 'Evidências (links)', 'Validação', 'Comentário']];
    acts.sort((x, y) => ((x.dados.data || '') + (x.dados.ini || '')).localeCompare((y.dados.data || '') + (y.dados.ini || '')));
    for (const x of acts) {
      const a = x.dados, r = a.r || {};
      rows.push([a.data, a.ini, a.fim, x.nome, x.agencia || '', NOMES[x.grupo], x.org, x.contacto, x.email, x.whatsapp, a.tipo, a.titulo, a.emgrupo ? 'Sim' : 'Não', (a.membros || []).map(m => m.nome).join('; '), a.local, a.dist, a.prov, a.publico, a.esperado, a.prod, a.guiao, a.estado,
        r.m, r.h, r.rp, r.ro, r.enc, r.mat, r.meio, r.emi, r.aud, r.views, r.alc, r.int, r.part, r.desc, r.qst, r.lic, r.colab, r.links, a.estado === 'Realizada' ? sim(r.cons) : '', a.estado === 'Realizada' && x.grupo !== 'A' ? sim(r.valp) : '',
        (a.ev || []).map(e => origin + '/api/file?u=' + encodeURIComponent(e.url)).join(' '), x.validacao, x.nota_val]);
    }
  }
  if (en) {
    const cols = new Set(['Agência responsável', 'Grupo', 'Tipo', 'Província', 'Estado', 'Em grupo', 'Consentimento', 'Validação prévia', 'Validação'].map(h => rows[0].indexOf(h)).filter(i => i >= 0));
    const gi = rows[0].indexOf('Grupo'), inv = Object.fromEntries(Object.entries(NOMES).map(([k, v]) => [v, NOMES_EN[k]]));
    rows = rows.map((r, ri) => (ri === 0 ? r.map(h => EN[h] || h) : r.map((v, ci) => (ci === gi && inv[v] ? inv[v] : cols.has(ci) && typeof v === 'string' && EN[v] ? EN[v] : v))));
  }
  const name = en ? (t === 'ppl' ? 'participants' : 'activities') : t === 'ppl' ? 'participantes' : 'actividades', dia = new Date().toISOString().slice(0, 10);
  // Por omissão: Excel (.xlsx). Com ?fmt=csv continua a sair em CSV.
  if (u.searchParams.get('fmt') === 'csv') {
    const csv = '\uFEFF' + rows.map(r => r.map(q).join(',')).join('\r\n');
    return new Response(csv, { headers: { 'content-type': 'text/csv; charset=utf-8', 'content-disposition': `attachment; filename="${en ? '16days' : '16dias'}_${name}_${dia}.csv"` } });
  }
  const buf = xlsx(rows, en ? (t === 'ppl' ? 'Participants' : 'Activities') : t === 'ppl' ? 'Participantes' : 'Actividades');
  return new Response(buf, { headers: { 'content-type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'content-disposition': `attachment; filename="${en ? '16days' : '16dias'}_${name}_${dia}.xlsx"` } });
}
