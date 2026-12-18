import { initLang, tr, lang } from './i18n';

const $ = s => document.querySelector(s);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const G = {
  A: { n: 'Mobilização comunitária (activista / líder sentinela)', types: ['Sessão interpessoal no bairro / comunidade', 'Roda de conversa comunitária', 'Sessão em mercado', 'Sessão em paragem de chapa / terminal', 'Acção em feira ou outro local de aglomeração', 'Sessão em universidade / escola', 'Sessão em igreja / mesquita', 'Distribuição de materiais informativos', 'Podcast / conversa gravada', 'Mobilização para evento da campanha'] },
  B: { n: 'Jornalista / Comunicador(a)', types: ['Programa de rádio', 'Debate (rádio, TV ou presencial)', 'Debate nas redes sociais / plataformas digitais', 'Live / podcast / entrevista', 'Programa temático de TV', 'Vídeo / reportagem', 'Artigo / peça escrita', 'Divulgação e amplificação de evento ou mensagem', 'Cobertura de evento', 'Participação em acção comunitária'] },
  C: { n: 'Influenciador(a) digital / criador(a) de conteúdos', types: ['Publicação própria (vídeo / reel)', 'Live / transmissão', 'Série de stories / publicações', 'Participação em Orange Talk', 'Amplificação de Orange Talk', 'Participação em evento', 'Participação em sessão comunitária', 'Podcast / conversa digital'] },
};
const AGENCIAS = ['ONU Mulheres', 'PNUD', 'UNFPA', 'UNESCO', 'OMS', 'Outra'];
const SEM_AG = '__sem'; // filtro: voluntários sem agência indicada
const agChip = p => (p?.ag ? `<span class="ag-chip">${esc(p.ag)}</span>` : '<span class="ag-chip vazio">Sem agência</span>');
const OUTRO = '__outro'; // opção "Outro tipo" na lista de tipos de actividade
const PROV = ['Cidade de Maputo', 'Maputo Província', 'Gaza', 'Inhambane', 'Sofala', 'Manica', 'Tete', 'Zambézia', 'Nampula', 'Cabo Delgado', 'Niassa', 'Nacional / Online'];
const EST = ['Planificada', 'Realizada', 'Adiada', 'Cancelada'];
const EVK = { lista: 'Lista de presença', foto: 'Fotografia', captura: 'Captura de ecrã (métricas)', media: 'Áudio / vídeo / PDF da peça', outro: 'Outro documento' };
const VAL = ['Por validar', 'Validada', 'Pedido de esclarecimento', 'Não aceite'];
const SIT = ['Planificada', 'Por reportar', 'Realizada · sem relato', 'Relatada', 'Adiada', 'Cancelada'];
const MESES = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
const DIAS = ['Domingo', 'Segunda-feira', 'Terça-feira', 'Quarta-feira', 'Quinta-feira', 'Sexta-feira', 'Sábado'];

let role = null, mine = null, all = [], cur = 'mine', open = null;
let pessoas = null; // voluntários registados (para membros de actividades em grupo)
// Actividade em grupo: membros guardados como { id, nome }; o nome actual vem do registo quando disponível.
const nomeMembro = m => (role === 'admin' && all.find(p => p.uid === m.id)?.profile.nome) || pessoas?.find(p => p.id === m.id)?.nome || m.nome || '';
const membrosTxt = a => (a.membros || []).map(nomeMembro).filter(Boolean).join(', ');
const isMembro = (a, uid) => (a.membros || []).some(m => m.id === uid);
const chipGrupo = a => a.emgrupo && a.membros?.length ? `<span class="chip c-grp" title="${esc(membrosTxt(a))}">Em grupo · ${a.membros.length + 1} pessoas</span>` : '';
// Painel: vista 'vol' (por voluntário) ou 'all' (todas as actividades); avol = voluntário aberto.
let amode = 'vol', avol = null, volQ = '';
const fechados = new Set(); // grupos de participante recolhidos na lista de actividades
let gsel = null; // galeria de fotografias limitada a um participante
const marcadas = new Set(); // actividades seleccionadas para validar em grupo
// Validação: ícones, cores e frases rápidas para o comentário.
const VMETA = { 'Por validar': ['○', 'vs-pend'], 'Validada': ['✓', 'vs-ok'], 'Pedido de esclarecimento': ['?', 'vs-q'], 'Não aceite': ['✕', 'vs-no'] };
const VCURTO = { 'Por validar': 'Por validar', 'Validada': 'Validada', 'Pedido de esclarecimento': 'Esclarecimento', 'Não aceite': 'Não aceite' };
const FRASES = ['Faltam fotografias ou lista de presença.', 'Confirme o consentimento para as fotografias.', 'O guião deve ser validado antes da divulgação.', 'As fotografias não estão nítidas.', 'O relato está incompleto.', 'Faltam os números de participantes.', 'Falta o link da publicação ou da peça.', 'Obrigada, bom trabalho!'];
const valEst = x => x.v.estado || 'Por validar';

const opts = (arr, sel, blank) => (blank ? `<option value="">${esc(blank)}</option>` : '') + arr.map(v => { const [k, l] = Array.isArray(v) ? v : [v, v]; return `<option value="${esc(k)}"${k === sel ? ' selected' : ''}>${esc(l)}</option>`; }).join('');
const num = v => { const n = Number(v); return isFinite(n) && n > 0 ? n : 0; };
const fmt = n => Number(n || 0).toLocaleString('pt-PT');
const nid = () => 'a' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
function toast(m, err, desfazer) {
  const t = $('#toast'); t.textContent = m; t.className = 'toast on' + (err ? ' err' : '');
  if (desfazer) { const b = document.createElement('button'); b.type = 'button'; b.className = 'undo'; b.textContent = 'Anular'; b.onclick = () => { t.className = 'toast'; desfazer(); }; t.append(' ', b); }
  clearTimeout(toast.h); toast.h = setTimeout(() => (t.className = 'toast'), desfazer ? 7000 : 4000);
}
function status(m) { const s = $('#status'); if (!m) { s.classList.add('hide'); return; } s.textContent = m; s.classList.remove('hide'); }
function dlabel(d) { if (!d) return 'Sem data'; const x = new Date(d + 'T12:00:00'); return isNaN(x) ? d : `${DIAS[x.getDay()]}, ${x.getDate()} ${MESES[x.getMonth()]} ${x.getFullYear()}`; }
const links = a => String(a.r?.links || '').split(/\s+/).filter(x => /^https?:\/\//.test(x));
const cnt = (a, k) => (a.ev || []).filter(e => e.k === k).length;
function reqs(g, a) {
  // O tipo de evidência já não se escolhe: qualquer ficheiro carregado conta.
  const nev = (a.ev || []).length;
  if (g === 'A') return [['Pessoas alcançadas', reach('A', a) > 0], ['Fotografia ou lista de presença', nev >= 1], ['Relato preenchido', !!a.r?.desc]];
  if (g === 'B') return [['Link ou ficheiro da peça', links(a).length + nev >= 1], ['Audiência ou alcance', reach('B', a) > 0], ['Relato preenchido', !!a.r?.desc]];
  return [['Link da publicação', links(a).length >= 1], ['Captura de métricas', nev >= 1], ['Relato preenchido', !!a.r?.desc]];
}
// Qualquer relato (texto, links ou números) ou evidência carregada conta como relatado.
const complete = (g, a) => !!((a.ev || []).length || ['desc', 'qst', 'lic', 'links', 'meio'].some(k => a.r?.[k]) || ['m', 'h', 'rp', 'ro', 'enc', 'mat', 'aud', 'conv', 'views', 'alc', 'int', 'part'].some(k => num(a.r?.[k]) > 0));
function reach(g, a) { const r = a.r || {}; if (g === 'A') return num(r.m) + num(r.h) + num(r.rp) + num(r.ro); if (g === 'B') return num(r.aud) || num(r.views); return num(r.views); }
const today = () => new Date().toISOString().slice(0, 10);
function situ(g, a) {
  const e = a.estado || 'Planificada';
  if (e === 'Cancelada') return ['Cancelada', 'c-bad'];
  if (e === 'Adiada') return ['Adiada', 'c-warn'];
  if (e === 'Realizada') return complete(g, a) ? ['Relatada', 'c-ok'] : ['Realizada · sem relato', 'c-warn'];
  if (a.data && a.data < today()) return ['Por reportar', 'c-warn'];
  return ['Planificada', 'c-plan'];
}
const sortActs = l => [...l].sort((x, y) => ((x.data || '9') + (x.ini || '')).localeCompare((y.data || '9') + (y.ini || '')));
// As evidências estão num armazenamento privado: abrem através do servidor, que verifica a sessão.
// Contactos: telefone legível, ligação para WhatsApp e para e-mail.
const telFmt = t => { const d = String(t || '').replace(/\D/g, ''); return /^2588\d{8}$/.test(d) ? '+258 ' + d.slice(3, 5) + ' ' + d.slice(5, 8) + ' ' + d.slice(8) : (t || ''); };
const waLink = t => { const d = String(t || '').replace(/\D/g, ''); return d.length >= 9 ? `<a class="wa" href="https://wa.me/${esc(d)}" target="_blank" rel="noopener">WhatsApp ${esc(telFmt(d))}</a>` : ''; };
const contactos = p => [`Tel. ${esc(telFmt(p.cont))}`, p.email ? `<a href="mailto:${esc(p.email)}">${esc(p.email)}</a>` : '', waLink(p.wa)].filter(Boolean).join('<br>');
// Evidências: miniaturas (foto, vídeo, áudio, PDF) e visualizador em ecrã inteiro.
const evKind = t => { t = String(t || '').toLowerCase(); return /^image\/(heic|heif)/.test(t) ? 'heic' : /^image\//.test(t) ? 'img' : /^video\//.test(t) ? 'video' : /^audio\//.test(t) ? 'audio' : /pdf/.test(t) ? 'pdf' : 'doc'; };
const EV_ICON = { video: '▶ Vídeo', audio: '♪ Áudio', pdf: 'PDF', heic: 'Foto (HEIC)', doc: 'Ficheiro' };
// Miniaturas: usa a versão pequena (th) quando existe; vídeos sem miniatura mostram só o ícone,
// para não descarregar o vídeo inteiro só para o mostrar na lista.
function thumbInner(t, src, alt = '', th = '') {
  const k = evKind(t);
  if (th) return `<img src="${th}" alt="${esc(alt)}" loading="lazy">${k === 'video' ? '<span class="play">▶</span>' : ''}`;
  if (k === 'img') return `<img src="${src}" alt="${esc(alt)}" loading="lazy">`;
  if (k === 'video') return `<span class="ico ico-video">${esc(EV_ICON.video)}</span>`;
  return `<span class="ico ico-${k}">${esc(EV_ICON[k])}</span>`;
}
function evLink(e, legenda) {
  const src = safeHref(e.url), cap = legenda || [EVK[e.k] || e.k, e.nome].filter(Boolean).join(' · ');
  return `<a class="th" href="${src}" target="_blank" rel="noopener" data-lb data-t="${esc(e.type)}" data-cap="${esc(cap)}">${thumbInner(e.type, src, EVK[e.k] || '', e.th ? safeHref(e.th) : '')}</a>`;
}
// Faixa de miniaturas no cartão da actividade (as restantes ficam acessíveis no visualizador).
function evStrip(evs, max = 6, cls = '') {
  if (!evs?.length) return '';
  return `<div class="evs mini${cls ? ' ' + cls : ''}">${evs.map((e, i) => `<div class="ev${i >= max ? ' hide' : ''}">${evLink(e)}</div>`).join('')}${evs.length > max ? `<button type="button" class="more" data-more="${max}" aria-label="Ver mais evidências">+${evs.length - max}</button>` : ''}</div>`;
}
// Anexos das submissões do Kobo (abertos através do servidor, que guarda o token).
const koboHref = (a, small) => esc('/api/admin/kobo/file?u=' + encodeURIComponent(small && a.s ? a.s : a.u) + '&n=' + encodeURIComponent(a.n || ''));
const koboAnx = l => `<td>${l?.length ? `<div class="evs kx">${l.map(a => `<div class="ev"><a class="th" href="${koboHref(a)}" target="_blank" rel="noopener" data-lb data-t="${esc(a.t)}" data-cap="${esc(a.n)}">${thumbInner(a.t, koboHref(a, true), a.n)}</a></div>`).join('')}</div>` : ''}</td>`;

let lb = null;
function lbOpen(box, i) {
  const items = [...box.querySelectorAll('a[data-lb]')].map(a => ({ href: a.getAttribute('href'), t: a.dataset.t || '', cap: a.dataset.cap || '' }));
  if (!items.length) return;
  if (!lb) {
    lb = document.createElement('div'); lb.id = 'lb';
    lb.setAttribute('role', 'dialog'); lb.setAttribute('aria-modal', 'true'); lb.setAttribute('aria-label', 'Evidência');
    lb.innerHTML = '<div class="lb-top"><span class="lb-cap"></span><span class="lb-n"></span><a class="lb-dl" rel="noopener">Descarregar</a><a class="lb-new" target="_blank" rel="noopener">Abrir noutro separador</a><button type="button" class="lb-x" aria-label="Fechar">✕</button></div><div class="lb-main"><button type="button" class="lb-nav lb-prev" aria-label="Anterior">‹</button><div class="lb-body"></div><button type="button" class="lb-nav lb-next" aria-label="Seguinte">›</button></div>';
    document.body.appendChild(lb);
    lb.addEventListener('click', e => {
      if (e.target.closest('.lb-x') || e.target.classList.contains('lb-body') || e.target.classList.contains('lb-main')) return lbClose();
      if (e.target.closest('.lb-prev')) lbGo(-1);
      if (e.target.closest('.lb-next')) lbGo(1);
    });
    window.addEventListener('keydown', e => {
      if (!lb.classList.contains('on')) return;
      if (e.key === 'Escape') { e.stopPropagation(); e.preventDefault(); lbClose(); }
      else if (e.key === 'ArrowLeft') lbGo(-1);
      else if (e.key === 'ArrowRight') lbGo(1);
    }, true);
    let x0 = null;
    lb.addEventListener('touchstart', e => { x0 = e.touches.length === 1 ? e.touches[0].clientX : null; }, { passive: true });
    lb.addEventListener('touchend', e => { if (x0 == null) return; const dx = e.changedTouches[0].clientX - x0; x0 = null; if (Math.abs(dx) > 60) lbGo(dx < 0 ? 1 : -1); });
  }
  lb.items = items; lb.i = Math.max(0, Math.min(i || 0, items.length - 1));
  lb.classList.add('on'); lbShow();
}
function lbShow() {
  const it = lb.items[lb.i], k = evKind(it.t), src = esc(it.href), body = lb.querySelector('.lb-body');
  const semVista = m => `<div class="lb-doc"><p>${esc(m)}</p><a class="btn pri" href="${src}${it.href.includes('?') ? '&amp;' : '?'}dl=1">Descarregar</a></div>`;
  body.innerHTML = k === 'img' || k === 'heic' ? `<img src="${src}" alt="${esc(it.cap)}">`
    : k === 'video' ? `<video src="${src}" controls autoplay playsinline></video>`
    : k === 'audio' ? `<div class="lb-aud"><span>♪</span><audio src="${src}" controls autoplay></audio></div>`
    : k === 'pdf' ? `<iframe src="${src}" title="${esc(it.cap)}"></iframe>`
    : semVista('Este tipo de ficheiro não pode ser mostrado aqui.');
  const im = body.querySelector('img');
  if (im) im.onerror = () => { body.innerHTML = semVista(k === 'heic' ? 'Este navegador não mostra fotos HEIC (iPhone). Descarregue o ficheiro para o ver.' : 'Não foi possível mostrar esta imagem.'); };
  const v = body.querySelector('video');
  if (v) v.onerror = () => { body.innerHTML = semVista('Não foi possível reproduzir este vídeo aqui.'); };
  lb.querySelector('.lb-cap').textContent = it.cap;
  lb.querySelector('.lb-n').textContent = lb.items.length > 1 ? `${lb.i + 1} de ${lb.items.length}` : '';
  lb.querySelector('.lb-dl').href = it.href + (it.href.includes('?') ? '&' : '?') + 'dl=1';
  lb.querySelector('.lb-new').href = it.href;
  lb.querySelectorAll('.lb-nav').forEach(b => b.classList.toggle('hide', lb.items.length < 2));
}
function lbGo(d) { if (!lb?.items?.length) return; lb.i = (lb.i + d + lb.items.length) % lb.items.length; lbShow(); }
function lbClose() { lb.classList.remove('on'); lb.querySelector('.lb-body').innerHTML = ''; }
// Envio automático para o Kobo: estado e botão para reenviar.
// Kobo: o envio automático continua no servidor; a parte visível está oculta. Mude para true para a mostrar de novo.
const MOSTRAR_KOBO = false;
const koboBadge = a => !MOSTRAR_KOBO || !a.kobo ? '' : `<br><small class="kb kb-${esc(a.kobo)}" title="${esc(a.koboErro || '')}">Kobo: ${a.kobo === 'ok' ? 'enviado' : a.kobo === 'erro' ? 'erro' : 'pendente'}</small>`;
function koboSyncMsg(d, extra) {
  let s = $('#k-sinc');
  if (!s) { s = document.createElement('p'); s.id = 'k-sinc'; s.className = 'note'; $('#k-msg').after(s); }
  s.textContent = `Envio automático da plataforma para o Kobo: ${fmt(d.enviados)} de ${fmt(d.total)} actividades enviadas` + (d.restam ? ` · ${fmt(d.restam)} por enviar` : '') + (d.com_erro ? ` · ${fmt(d.com_erro)} com erro${d.ultimoErro ? ' (' + d.ultimoErro + ')' : ''}` : '') + (extra ? ' · ' + extra : '');
}
async function koboSyncUI() {
  if (!$('#k-sync')) {
    const b = document.createElement('button'); b.type = 'button'; b.id = 'k-sync'; b.className = 'btn sm'; b.textContent = 'Enviar tudo para o Kobo';
    $('#k-load').after(b); b.onclick = () => koboSync(true);
  }
  try { const d = await api('/api/admin/kobo/sync'); if (d.configurado) koboSyncMsg(d); } catch {}
}
async function koboSync(tudo) {
  const b = $('#k-sync'); b.disabled = true; let d, primeira = true, n = 0;
  try {
    do { d = await api('/api/admin/kobo/sync', { method: 'POST', body: { tudo: tudo && primeira } }); primeira = false; n += d.feitos; koboSyncMsg(d, 'a enviar…'); } while (d.restam > 0 && d.feitos > 0);
    koboSyncMsg(d, `${fmt(n)} enviada(s) agora`);
    toast(d.com_erro ? 'Envio para o Kobo concluído com erros.' : 'Envio para o Kobo concluído.', !!d.com_erro);
    await loadAdmin(); renderAdmin(); koboLoad();
  } catch (e) { toast(e.message, true); } finally { b.disabled = false; }
}
const safeHref = u => /^(https:\/\/|db:f[a-f0-9]{20}$)/.test(u) ? esc('/api/file?u=' + encodeURIComponent(u)) : '#';

async function api(path, { method = 'GET', body } = {}) {
  const r = await fetch(path, { method, headers: body ? { 'content-type': 'application/json' } : {}, body: body ? JSON.stringify(body) : undefined, credentials: 'same-origin' });
  let j = null; try { j = await r.json(); } catch {}
  if (!r.ok) { const e = new Error(j?.erro || 'Ocorreu um erro. Tente novamente.'); e.status = r.status; throw e; }
  return j;
}

async function load() {
  try {
    const me = await api('/api/me');
    role = me.role;
    if (role === 'p') { mine = { profile: me.profile, acts: me.acts, grupo: me.grupo || [] }; cur = 'mine'; }
    else { cur = 'admin'; await loadAdmin(); }
  } catch (e) {
    if (e.status === 401) { role = null; mine = null; }
    else { status('Não foi possível ligar ao servidor. Verifique a ligação e recarregue a página.'); return; }
  }
  status('');
  render();
}
async function loadAdmin() { const d = await api('/api/admin/data'); all = d.people; }

async function saveAct(a, msg) {
  const i = mine.acts.findIndex(x => x.id === a.id);
  if (i >= 0) mine.acts[i] = a; else mine.acts.push(a);
  render();
  try { await api('/api/activities/' + a.id, { method: 'PUT', body: a }); toast(msg || 'Gravado.'); }
  catch (e) { toast(e.message, true); if (e.status === 401) load(); }
}

/* ---------- vistas ---------- */
function show(v) {
  for (const id of ['v-login', 'v-reg', 'v-mine', 'v-admin']) $('#' + id).classList.toggle('hide', id !== v);
  $('#tab-mine').classList.toggle('hide', role !== 'p');
  $('#tab-admin').classList.toggle('hide', role !== 'admin');
  $('#tab-mine').setAttribute('aria-selected', v !== 'v-admin');
  $('#tab-admin').setAttribute('aria-selected', v === 'v-admin');
  $('#b-out').classList.toggle('hide', !role);
  $('#b-adm').classList.toggle('hide', !!role);
  if (role) $('#f-adm').classList.add('hide');
}
function render() {
  if (!role) { show('v-login'); return; }
  if (role === 'admin') { show('v-admin'); renderAdmin(); return; }
  if (cur === 'reg') { show('v-reg'); return; }
  show('v-mine');
  const p = mine.profile, g = p.grupo, acts = mine.acts || [];
  $('#me-name').textContent = p.nome;
  $('#me-meta').textContent = [G[g]?.n, p.org, p.prov, p.dist].filter(Boolean).join(' · ');
  // Actividades em grupo em que participa (organizadas por outros) entram na mesma lista, por data.
  const outras = (mine.grupo || []).map(a => ({ ...a, _grupo: true }));
  const todas = [...acts, ...outras];
  const done = acts.filter(a => a.estado === 'Realizada'), comp = done.filter(a => complete(g, a)), pend = acts.filter(a => situ(g, a)[0] === 'Por reportar');
  const rl = g === 'A' ? 'Pessoas alcançadas' : g === 'B' ? 'Audiência estimada' : 'Visualizações';
  $('#me-stats').innerHTML = [[todas.length, 'Planificadas'], [todas.filter(a => a.estado === 'Realizada').length, 'Realizadas'], [comp.length, 'Relatadas'], [pend.length, 'Por reportar'], [fmt(done.reduce((s, a) => s + reach(g, a), 0)), rl]]
    .map(([n, l]) => `<div class="stat"><b>${esc(n)}</b><span>${esc(l)}</span></div>`).join('');
  if (!todas.length) { $('#me-list').innerHTML = `<div class="empty"><h3>Ainda não planificou nenhuma actividade</h3><p>Carregue em “+ Nova actividade” e indique o quê, onde e quando. Também pode registar actividades que já realizou, mesmo de dias anteriores.</p></div>`; return; }
  let last = '', h = '';
  for (const a of sortActs(todas)) {
    if (a.data !== last) { last = a.data; h += `<div class="day">${esc(dlabel(a.data))}</div>`; }
    const v = a.val || {};
    const valChip = v.estado && v.estado !== 'Por validar' ? `<span class="chip ${v.estado === 'Validada' ? 'c-ok' : 'c-blue'}">ONU Mulheres: ${esc(v.estado)}</span>` : '';
    if (a._grupo) {
      h += `<div class="act act-grp"><div class="t">${esc(a.ini || '--:--')}<small>até ${esc(a.fim || '--:--')}</small></div><div>
     <h3>${esc(a.titulo || a.tipo)}</h3>
     <div class="m">${esc(a.tipo)} · ${esc(a.local)}${a.dist ? ', ' + esc(a.dist) : ''} · ${esc(a.prov)}</div>
     <div class="m"><b>Organizada por:</b> ${esc(a.org)} · <b>Membros:</b> ${esc(membrosTxt(a))}</div>
     <div class="chips"><span class="chip ${situ('X', a)[1]}">${esc(a.estado || 'Planificada')}</span>${chipGrupo(a)}<span class="chip c-plan">${(a.ev || []).length} evidência(s)</span>${valChip}</div>
     ${evStrip(a.ev)}<p class="sec-p" style="margin:6px 0 0">Actividade em grupo: quem organiza (${esc(a.org)}) faz o relato e carrega as evidências.</p>
    </div></div>`;
      continue;
    }
    const [st, c] = situ(g, a);
    h += `<div class="act"><div class="t">${esc(a.ini || '--:--')}<small>até ${esc(a.fim || '--:--')}</small></div><div>
     <h3>${esc(a.titulo || a.tipo)}</h3>
     <div class="m">${esc(a.tipo)} · ${esc(a.local)}${a.dist ? ', ' + esc(a.dist) : ''} · ${esc(a.prov)}</div>
     ${a.emgrupo && a.membros?.length ? `<div class="m"><b>Membros do grupo:</b> ${esc(membrosTxt(a))}</div>` : ''}
     <div class="chips"><span class="chip ${c}">${esc(st)}</span>${chipGrupo(a)}<span class="chip c-plan">${(a.ev || []).length} evidência(s)</span>${valChip}</div>
     ${v.nota ? `<div class="note" style="margin:6px 0"><b>Comentário da ONU Mulheres:</b> ${esc(v.nota)}</div>` : ''}
     ${evStrip(a.ev)}<div class="row"><button class="btn sm pri" data-rep="${esc(a.id)}">Relatar e evidências</button><button class="btn sm" data-ed="${esc(a.id)}">Editar plano</button></div>
    </div></div>`;
  }
  $('#me-list').innerHTML = h;
}

function regForm() {
  cur = 'reg'; show('v-reg');
  const p = mine.profile;
  $('#r-nome').value = p.nome || ''; $('#r-grupo').innerHTML = opts(Object.keys(G).map(k => [k, G[k].n]), p.grupo);
  $('#r-ag').innerHTML = opts(AGENCIAS, p.ag, 'Escolha a agência'); $('#r-org').value = p.org || ''; $('#r-cont').value = telFmt(p.cont); $('#r-email').value = p.email || ''; $('#r-wa').value = telFmt(p.wa || p.cont); $('#r-prov').innerHTML = opts(PROV, p.prov); $('#r-dist').value = p.dist || '';
}

/* ---------- diálogos ---------- */
const ov = () => $('#ov'), dlg = () => $('#dlg');
function openDlg(html) { dlg().innerHTML = html; ov().classList.add('on'); document.body.style.overflow = 'hidden'; const f = dlg().querySelector('input,select,textarea'); f && f.focus(); }
function closeDlg() { ov().classList.remove('on'); dlg().innerHTML = ''; document.body.style.overflow = ''; }

function planDlg(id) {
  const g = mine.profile.grupo, a = (mine.acts || []).find(x => x.id === id) || { data: '', prov: mine.profile.prov, dist: mine.profile.dist };
  const outroTipo = !!a.tipo && !G[g].types.includes(a.tipo); // tipo escrito pelo participante (ou antigo "Outra…")
  openDlg(`<h2>${id ? 'Editar plano' : 'Nova actividade'}</h2><p style="color:var(--mute);margin:0">Indique o que vai fazer, ou o que já fez, onde e quando. Pode registar actividades de dias anteriores.</p>
  <form id="f-plan">
   <label for="p-tipo">Tipo de actividade</label><select id="p-tipo" required>${opts(G[g].types, outroTipo ? OUTRO : a.tipo, 'Escolha o tipo')}<option value="${OUTRO}"${outroTipo ? ' selected' : ''}>Outro tipo (escreva qual)</option></select>
   <div id="p-tipo-o-box"${outroTipo ? '' : ' class="hide"'}><label for="p-tipo-o">Qual é o tipo de actividade?</label><input id="p-tipo-o" maxlength="100" value="${esc(outroTipo ? a.tipo : '')}" placeholder="Ex.: Marcha comunitária, teatro, feira de saúde…"></div>
   <fieldset class="grp-f"><label class="chk"><input type="checkbox" id="p-grp"${a.emgrupo ? ' checked' : ''}>É uma actividade em grupo, com outros voluntários</label>
    <div id="p-grp-box"${a.emgrupo ? '' : ' class="hide"'}>
     <label for="p-mq">Membros do grupo <small>(só voluntários com perfil na plataforma)</small></label>
     <div class="mbr-chips" id="p-mch"></div>
     <input id="p-mq" autocomplete="off" placeholder="Escreva o nome de um voluntário registado…" role="combobox" aria-expanded="false" aria-controls="p-mres">
     <div class="mbr-res" id="p-mres" role="listbox"></div>
    </div></fieldset>
   <label for="p-tit">Título / tema <small>(ex.: “Diálogo sobre denúncia de VBG com vendedoras do Mercado Xipamanine”)</small></label><input id="p-tit" value="${esc(a.titulo)}" required>
   <label for="p-loc">${g === 'C' ? 'Plataforma(s) / local' : g === 'B' ? 'Órgão, plataforma ou local' : 'Local exacto'}</label><input id="p-loc" value="${esc(a.local)}" required placeholder="${g === 'C' ? 'Instagram, TikTok, Facebook…' : g === 'B' ? 'Rádio…, TV…, página…' : 'Bairro…, Mercado…, Escola…, Paragem…'}">
   <div class="g2">
    <div><label for="p-prov">Província</label><select id="p-prov" required>${opts(PROV, a.prov, 'Escolha')}</select></div>
    <div><label for="p-dist">Distrito / bairro</label><input id="p-dist" value="${esc(a.dist)}"></div>
   </div>
   <div class="g4">
    <div style="grid-column:span 2"><label for="p-data">Data</label><input type="date" id="p-data" value="${esc(a.data)}"></div>
    <div><label for="p-ini">Início</label><input type="time" id="p-ini" value="${esc(a.ini)}"></div>
    <div><label for="p-fim">Fim</label><input type="time" id="p-fim" value="${esc(a.fim)}"></div>
   </div>
   <div class="g2">
    <div><label for="p-pub">Público-alvo</label><input id="p-pub" value="${esc(a.publico)}" placeholder="Ex.: vendedoras, estudantes, ouvintes"></div>
    <div><label for="p-esp">${g === 'A' ? 'Participantes esperados' : g === 'B' ? 'Audiência esperada' : 'Alcance esperado'}</label><input type="number" min="0" inputmode="numeric" id="p-esp" value="${esc(a.esperado)}"></div>
   </div>
   <label for="p-prod">Produtos previstos <small>(ex.: 1 sessão com 40 pessoas, 2 reels, 1 programa de rádio)</small></label><input id="p-prod" value="${esc(a.prod)}" maxlength="300">
   <label for="p-parc">Parceiros / convidados <small>(opcional)</small></label><input id="p-parc" value="${esc(a.parc)}">
   <label for="p-gui">Guião ou mensagens para validação da ONU Mulheres <small>(link ou texto, se aplicável; submeter antes da divulgação)</small></label><textarea id="p-gui" style="min-height:60px">${esc(a.guiao)}</textarea>
   <div class="foot">${id ? `<button type="button" class="btn del" id="p-del">Eliminar</button><span class="sp"></span>` : ''}<button type="button" class="btn" id="p-x">Cancelar</button><button class="btn pri">Gravar plano</button></div>
  </form>`);
  $('#p-x').onclick = closeDlg;
  // Membros (actividade em grupo)
  let membros = (a.membros || []).map(m => ({ id: m.id, nome: m.nome }));
  const drawM = () => {
    $('#p-mch').innerHTML = membros.length ? membros.map(m => `<span class="mbr">${esc(nomeMembro(m))}<button type="button" data-mrm="${esc(m.id)}" aria-label="Retirar ${esc(nomeMembro(m))}">×</button></span>`).join('') : '<small style="color:var(--mute)">Ainda sem membros.</small>';
  };
  const findM = () => {
    const q = $('#p-mq').value.trim().toLowerCase(), box = $('#p-mres');
    if (!q) { box.innerHTML = ''; $('#p-mq').setAttribute('aria-expanded', 'false'); return; }
    if (!pessoas) { box.innerHTML = '<div class="mbr-n">A carregar a lista de voluntários…</div>'; return; }
    const norm = s => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
    const l = pessoas.filter(p => !membros.some(m => m.id === p.id) && norm(p.nome).includes(norm(q))).slice(0, 8);
    box.innerHTML = l.length ? l.map(p => `<button type="button" role="option" data-madd="${esc(p.id)}"><b>${esc(p.nome)}</b><small>${esc([G[p.grupo]?.n, p.prov].filter(Boolean).join(' · '))}</small></button>`).join('')
      : '<div class="mbr-n">Nenhum voluntário registado com esse nome. Só pode adicionar quem já tem perfil na plataforma: peça à pessoa que se registe primeiro.</div>';
    $('#p-mq').setAttribute('aria-expanded', 'true');
  };
  const loadP = async () => { if (pessoas) return; try { pessoas = (await api('/api/participants')).people; drawM(); findM(); } catch (e) { $('#p-mres').innerHTML = `<div class="mbr-n">${esc(e.message)}</div>`; } };
  drawM(); if (a.emgrupo) loadP();
  $('#p-grp').addEventListener('change', () => { const on = $('#p-grp').checked; $('#p-grp-box').classList.toggle('hide', !on); if (on) { loadP(); $('#p-mq').focus(); } });
  $('#p-mq').addEventListener('input', findM);
  $('#p-mq').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); $('#p-mres [data-madd]')?.click(); } });
  $('#p-mres').addEventListener('click', e => { const b = e.target.closest('[data-madd]'); if (!b) return; const p = pessoas.find(x => x.id === b.dataset.madd); if (p) membros.push({ id: p.id, nome: p.nome }); $('#p-mq').value = ''; findM(); drawM(); $('#p-mq').focus(); });
  $('#p-mch').addEventListener('click', e => { const b = e.target.closest('[data-mrm]'); if (!b) return; membros = membros.filter(m => m.id !== b.dataset.mrm); drawM(); });
  const tipoSync = () => { const o = $('#p-tipo').value === OUTRO; $('#p-tipo-o-box').classList.toggle('hide', !o); $('#p-tipo-o').required = o; };
  $('#p-tipo').addEventListener('change', () => { tipoSync(); if ($('#p-tipo').value === OUTRO) $('#p-tipo-o').focus(); });
  tipoSync();
  if (id) $('#p-del').onclick = async () => {
    const b = $('#p-del'); if (!b.dataset.c) { b.dataset.c = 1; b.textContent = 'Confirmar eliminação'; return; }
    closeDlg(); mine.acts = mine.acts.filter(x => x.id !== id); render();
    try { await api('/api/activities/' + id, { method: 'DELETE' }); toast('Actividade eliminada.'); } catch (e) { toast(e.message, true); load(); }
  };
  $('#f-plan').addEventListener('submit', e => {
    e.preventDefault();
    const tipo = $('#p-tipo').value === OUTRO ? $('#p-tipo-o').value.replace(/\s+/g, ' ').trim() : $('#p-tipo').value;
    if (!tipo) return toast('Escreva qual é o tipo de actividade.', true);
    const n = { ...a, id: a.id || nid(), tipo, titulo: $('#p-tit').value.trim(), local: $('#p-loc').value.trim(), prov: $('#p-prov').value, dist: $('#p-dist').value.trim(), data: $('#p-data').value, ini: $('#p-ini').value, fim: $('#p-fim').value, publico: $('#p-pub').value.trim(), esperado: num($('#p-esp').value), parc: $('#p-parc').value.trim(), prod: $('#p-prod').value.trim(), guiao: $('#p-gui').value.trim(), estado: a.estado || 'Planificada' };
    n.emgrupo = $('#p-grp').checked; n.membros = n.emgrupo ? membros : [];
    if (n.emgrupo && !membros.length) { $('#p-mq').focus(); return toast('Adicione pelo menos um membro do grupo (voluntário registado) ou desmarque “actividade em grupo”.', true); }
    if (!n.criado) n.criado = new Date().toISOString();
    // Actividade nova com data já passada: grava e abre logo o relato, para registar o que aconteceu.
    const jaPassou = !id && n.data && n.data < today() && n.estado === 'Planificada';
    closeDlg();
    if (jaPassou) saveAct(n, 'Actividade registada. Agora relate o que aconteceu e carregue as evidências.').then(() => { if (mine.acts.some(x => x.id === n.id)) repDlg(n.id); });
    else saveAct(n, id ? 'Plano actualizado.' : 'Actividade planificada.');
  });
}

function repDlg(id) {
  const g = mine.profile.grupo, a0 = (mine.acts || []).find(x => x.id === id); if (!a0) return;
  const a = JSON.parse(JSON.stringify(a0)); a.r = a.r || {}; a.ev = a.ev || []; const r = a.r;
  const nf = (k, l) => `<div><label for="q-${k}">${l}</label><input type="number" min="0" inputmode="numeric" id="q-${k}" value="${esc(r[k] ?? '')}"></div>`;
  const reachF = g === 'A' ? `<fieldset><legend>Pessoas alcançadas <small>(estimativa por sexo e idade, quando possível)</small></legend><div class="g4">${nf('m', 'Mulheres (18+)')}${nf('h', 'Homens (18+)')}${nf('rp', 'Raparigas (&lt;18)')}${nf('ro', 'Rapazes (&lt;18)')}</div><div class="g2">${nf('enc', 'Pedidos de ajuda encaminhados <small>(sem dados pessoais)</small>')}${nf('mat', 'Materiais distribuídos')}</div></fieldset>`
    : g === 'B' ? `<fieldset><legend>Emissão e audiência</legend><div class="g2"><div><label for="q-meio">Órgão / programa / canal</label><input id="q-meio" value="${esc(r.meio)}"></div><div><label for="q-emi">Data e hora de emissão</label><input id="q-emi" value="${esc(r.emi)}" placeholder="Ex.: 28/11, 18h00"></div>${nf('aud', 'Audiência estimada')}${nf('conv', 'Convidados / oradores')}</div><p style="margin:10px 0 0;color:var(--mute)">Se foi publicado online:</p><div class="g4">${nf('views', 'Visualizações')}${nf('alc', 'Alcance')}${nf('int', 'Interacções')}${nf('part', 'Partilhas')}</div></fieldset>`
      : `<fieldset><legend>Métricas</legend><div class="g4">${nf('views', 'Visualizações')}${nf('alc', 'Alcance')}${nf('int', 'Interacções')}${nf('part', 'Partilhas')}</div></fieldset>`;
  openDlg(`<h2>Relato e evidências</h2><p style="margin:0;color:var(--mute)">${esc(a.titulo)} · ${esc(dlabel(a.data))}, ${esc(a.ini)}–${esc(a.fim)} · ${esc(a.local)}</p>
  <form id="f-rep">
   <label for="q-est">Situação</label><select id="q-est">${opts(EST, a.estado || 'Planificada')}</select>
   ${reachF}
   <label for="q-desc">O que foi feito? <small>(${g === 'A' ? 'temas discutidos, mensagens, dinâmica' : 'conteúdo, mensagens abordadas, formato'})</small></label><textarea id="q-desc">${esc(r.desc)}</textarea>
   <label for="q-qst">${g === 'A' ? 'Perguntas frequentes e percepções da comunidade <small>(sem dados pessoais)</small>' : 'Reacções e perguntas do público'}</label><textarea id="q-qst">${esc(r.qst)}</textarea>
   <label for="q-colab">${g === 'A' ? 'Influenciadores ou jornalistas envolvidos' : 'Acções comunitárias ou eventos apoiados'} <small>(se houver; breve descrição da colaboração)</small></label><input id="q-colab" value="${esc(r.colab)}" maxlength="500">
   <label for="q-lic">Desafios e lições aprendidas</label><textarea id="q-lic" style="min-height:70px">${esc(r.lic)}</textarea>
   <label for="q-links">Links <small>(publicações, gravações, artigos — um por linha)</small></label><textarea id="q-links" style="min-height:70px" placeholder="https://…">${esc(r.links)}</textarea>
   ${g === 'A' ? '' : `<label class="chk"><input type="checkbox" id="q-valp"${r.valp ? ' checked' : ''}>O guião ou conteúdo com mensagens da campanha foi validado pela ONU Mulheres antes da divulgação.</label>`}
   <fieldset><legend>Evidências</legend>
    <ul class="req" id="q-req"></ul>
    <div><label for="q-f">Ficheiros <small>(fotos, PDF, vídeo ou áudio)</small></label><input type="file" id="q-f" multiple accept="image/*,application/pdf,video/*,audio/*"></div>
    <div class="row" style="margin-top:10px"><button type="button" class="btn" id="q-up">Carregar evidências</button><span id="q-prog" style="color:var(--mute)"></span></div>
    <div class="evs" id="q-evs"></div>
   </fieldset>
   <div class="foot"><button type="button" class="btn" id="q-x">Fechar</button><button class="btn pri">Gravar relato</button></div>
  </form>`);
  const read = () => {
    a.estado = $('#q-est').value;
    for (const k of ['m', 'h', 'rp', 'ro', 'enc', 'mat', 'aud', 'conv', 'views', 'alc', 'int', 'part']) if ($('#q-' + k)) r[k] = num($('#q-' + k).value);
    for (const k of ['meio', 'emi']) if ($('#q-' + k)) r[k] = $('#q-' + k).value.trim();
    r.desc = $('#q-desc').value.trim(); r.qst = $('#q-qst').value.trim(); r.lic = $('#q-lic').value.trim(); r.links = $('#q-links').value.trim();
    r.colab = $('#q-colab').value.trim(); if ($('#q-valp')) r.valp = $('#q-valp').checked;
    // Relatar ou carregar evidências marca a actividade como realizada (excepto se foi cancelada).
    const relatou = a.ev.length || ['desc', 'qst', 'lic', 'links', 'meio'].some(k => r[k]) || ['m', 'h', 'rp', 'ro', 'enc', 'mat', 'aud', 'conv', 'views', 'alc', 'int', 'part'].some(k => r[k] > 0);
    if (relatou && ['Planificada', 'Adiada'].includes(a.estado)) { a.estado = 'Realizada'; $('#q-est').value = 'Realizada'; }
  };
  const commit = msg => { read(); a.reportado = new Date().toISOString(); return saveAct(JSON.parse(JSON.stringify(a)), msg); };
  const drawEv = () => {
    read();
    $('#q-req').innerHTML = reqs(g, a).map(([l, ok]) => `<li class="${ok ? 'y' : ''}">${esc(l)}</li>`).join('');
    $('#q-evs').innerHTML = a.ev.length ? a.ev.map((e, i) => {
      const img = /^image\//.test(e.type || ''), src = safeHref(e.url);
      return `<div class="ev">${evLink(e)}<div class="cap"><span>${esc(EVK[e.k] || e.k)}</span><button type="button" data-rm="${i}">Remover</button></div></div>`;
    }).join('') : '<span style="color:var(--mute)">Ainda sem ficheiros.</span>';
  };
  drawEv();
  $('#f-rep').addEventListener('input', e => { if (['q-links', 'q-desc', 'q-aud', 'q-views', 'q-m', 'q-h', 'q-rp', 'q-ro'].includes(e.target.id)) drawEv(); });
  $('#q-evs').addEventListener('click', async e => {
    const b = e.target.closest('[data-rm]'); if (!b) return;
    if (!b.dataset.c) { b.dataset.c = 1; b.textContent = 'Confirmar'; return; }
    const [ev] = a.ev.splice(Number(b.dataset.rm), 1); drawEv();
    await commit('Evidência removida.');
    if (ev) for (const u of [ev.url, ev.th].filter(Boolean)) api('/api/upload', { method: 'DELETE', body: { url: u, actId: a.id } }).catch(() => {});
  });
  $('#q-x').onclick = closeDlg;
  $('#q-up').onclick = async () => {
    const files = [...$('#q-f').files]; if (!files.length) return toast('Escolha primeiro os ficheiros.', true);
    const btn = $('#q-up'); btn.disabled = true; let ok = 0;
    for (const [i, f0] of files.entries()) {
      $('#q-prog').textContent = `A carregar ${i + 1} de ${files.length}…`;
      try {
        const f = await shrink(f0);
        if (f.size > 30 * 1024 * 1024) { toast(`“${f0.name}” tem mais de 30 MB. Para vídeos longos, partilhe o link (YouTube, Facebook, Drive) no relato.`, true); continue; }
        const tipo = f.type || tipoPorNome(f0.name);
        const url = await enviarFicheiro(f, tipo, f0.name, pc => { $('#q-prog').textContent = `A carregar ${i + 1} de ${files.length}… ${pc}%`; });
        const item = { url, k: /^image\//.test(tipo) ? 'foto' : 'media', type: tipo, nome: f0.name.slice(0, 120), em: new Date().toISOString() };
        const tb = await miniatura(f).catch(() => null);
        if (tb) item.th = await enviarFicheiro(tb, 'image/jpeg', 'miniatura.jpg').catch(() => undefined);
        if (!item.th) delete item.th;
        a.ev.push(item); ok++;
      } catch (e) { toast(`Falhou o carregamento de ${f0.name}: ${e.message || 'erro'}`, true); }
    }
    btn.disabled = false; $('#q-prog').textContent = ''; $('#q-f').value = ''; drawEv();
    if (ok) commit(`${ok} evidência(s) carregada(s).`);
  };
  $('#f-rep').addEventListener('submit', e => { e.preventDefault(); commit('Relato gravado.'); closeDlg(); });
}

// Envia um ficheiro para a base de dados, em partes de 2,5 MB. Devolve a referência "db:<id>".
const tipoPorNome = n => ({ jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp', heic: 'image/heic', heif: 'image/heif', pdf: 'application/pdf', mp4: 'video/mp4', mov: 'video/quicktime', webm: 'video/webm', mp3: 'audio/mpeg', m4a: 'audio/mp4', '3gp': 'video/3gpp', mkv: 'video/x-matroska', avi: 'video/x-msvideo', opus: 'audio/ogg', amr: 'audio/amr', gif: 'image/gif', jfif: 'image/jpeg', ogg: 'audio/ogg', wav: 'audio/wav', aac: 'audio/aac' })[String(n).split('.').pop().toLowerCase()] || '';
async function enviarFicheiro(f, tipo, nome, prog) {
  const ini = await api('/api/ficheiro', { method: 'POST', body: { tipo, nome, tam: f.size } });
  for (let n = 0; n < ini.partes; n++) {
    const parte = f.slice(n * ini.parte, (n + 1) * ini.parte);
    let feito = false, erro = '';
    for (let t = 0; t < 3 && !feito; t++) {
      const r = await fetch(`/api/ficheiro?id=${ini.id}&n=${n}`, { method: 'PUT', body: parte, headers: { 'content-type': 'application/octet-stream' } }).catch(() => null);
      if (r?.ok) feito = true;
      else { erro = r ? (await r.json().catch(() => ({}))).erro || '' : 'sem ligação à internet'; await new Promise(res => setTimeout(res, 1500 * (t + 1))); }
    }
    if (!feito) throw new Error(erro || 'falha no envio');
    prog?.(Math.round((n + 1) / ini.partes * 100));
  }
  return 'db:' + ini.id;
}
// Miniatura pequena (até 360 px) de fotos e vídeos, para as listas do painel gastarem pouco.
async function miniatura(f) {
  let src, w, h;
  if (/^image\/(jpeg|png|webp)$/.test(f.type)) { src = await createImageBitmap(f); w = src.width; h = src.height; }
  else if (/^video\//.test(f.type)) {
    const url = URL.createObjectURL(f), v = document.createElement('video');
    v.muted = true; v.playsInline = true; v.preload = 'auto'; v.src = url;
    try {
      await new Promise((ok, ko) => { v.onloadeddata = ok; v.onerror = ko; setTimeout(ko, 8000); });
      v.currentTime = Math.min(1, (v.duration || 2) / 2);
      await new Promise((ok, ko) => { v.onseeked = ok; setTimeout(ko, 8000); });
    } catch { URL.revokeObjectURL(url); return null; }
    src = v; w = v.videoWidth; h = v.videoHeight; setTimeout(() => URL.revokeObjectURL(url), 1000);
  } else return null;
  if (!w || !h) return null;
  const s = Math.min(1, 360 / Math.max(w, h)), c = document.createElement('canvas');
  c.width = Math.round(w * s); c.height = Math.round(h * s);
  c.getContext('2d').drawImage(src, 0, 0, c.width, c.height);
  const b = await new Promise(res => c.toBlob(res, 'image/jpeg', 0.7));
  return b ? new File([b], 'miniatura.jpg', { type: 'image/jpeg' }) : null;
}
// Reduz fotografias grandes antes de enviar (poupa dados móveis).
async function shrink(f) {
  if (!/^image\/(jpeg|png|webp)$/.test(f.type) || f.size < 6e5) return f;
  try {
    const bmp = await createImageBitmap(f); const s = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
    const c = document.createElement('canvas'); c.width = Math.round(bmp.width * s); c.height = Math.round(bmp.height * s);
    c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
    const b = await new Promise(res => c.toBlob(res, 'image/jpeg', 0.82));
    return b && b.size < f.size ? new File([b], f.name.replace(/\.\w+$/, '') + '.jpg', { type: 'image/jpeg' }) : f;
  } catch { return f; }
}

/* ---------- painel ONU Mulheres ---------- */
function rows() { const out = []; for (const p of all) for (const a of p.acts || []) out.push({ p, a, g: p.profile.grupo, v: a.val || {} }); return out; }
function bars(el, m) {
  const e = Object.entries(m).sort((x, y) => y[1] - x[1]); const mx = Math.max(1, ...e.map(x => x[1]));
  el.innerHTML = e.length ? e.map(([k, n]) => `<div class="b"><span>${esc(k)}</span><div class="tr"><div class="fl" style="width:${n / mx * 100}%"></div></div><span class="n">${n}</span></div>`).join('') : '<p style="color:var(--mute)">Sem dados.</p>';
}
/* Painel: filtros e vista por voluntário */
function filtros() {
  const sel = amode === 'vol' && avol ? all.find(p => p.uid === avol) || null : null;
  return { a: $('#fl-a').value, g: $('#fl-g').value, p: $('#fl-p').value, s: $('#fl-s').value, v: $('#fl-v').value, q: $('#fl-q').value.trim().toLowerCase(), sel };
}
const agOk = (pr, f) => !f.a || (f.a === SEM_AG ? !pr.ag : pr.ag === f.a);
function actMatch(x, f) {
  return (!f.sel || x.p.uid === f.sel.uid || isMembro(x.a, f.sel.uid)) && agOk(x.p.profile, f) && (!f.g || x.g === f.g) && (!f.p || x.a.prov === f.p) && (!f.s || situ(x.g, x.a)[0] === f.s) && (!f.v || (x.a.val?.estado || 'Por validar') === f.v)
    && (!f.q || [x.p.profile.nome, x.p.profile.org, x.a.local, x.a.tipo, x.a.titulo, x.a.dist, membrosTxt(x.a)].join(' ').toLowerCase().includes(f.q));
}
const dshort = d => { const x = new Date(d + 'T12:00:00'); return isNaN(x) ? d : `${x.getDate()} ${MESES[x.getMonth()]}`; };
function volStats(p) {
  const g = p.profile.grupo, ac = p.acts || [], t = today();
  // Actividades em grupo em que é membro (organizadas por outros): contam como planificadas/realizadas;
  // o relato e as evidências continuam a cargo de quem organiza.
  const gr = all.flatMap(o => o.uid === p.uid ? [] : (o.acts || []).filter(a => isMembro(a, p.uid)));
  const s = { n: ac.length + gr.length, done: gr.filter(a => a.estado === 'Realizada').length, comp: 0, pend: 0, falta: 0, val: 0, reach: 0, next: '' };
  for (const a of ac) {
    if (a.estado === 'Realizada') {
      s.done++; s.reach += reach(g, a);
      if (complete(g, a)) s.comp++; else s.falta++;
      if (!a.val?.estado || a.val.estado === 'Por validar') s.val++;
    } else if (situ(g, a)[0] === 'Por reportar') s.pend++;
  }
  for (const a of [...ac, ...gr]) if (a.data && a.data >= t && !['Cancelada', 'Realizada'].includes(a.estado) && (!s.next || a.data < s.next)) s.next = a.data;
  s.todo = s.pend + s.falta;
  return s;
}
function renderVols(ppl, f) {
  const o = $('#fl-o').value;
  const L = ppl.map(p => ({ p, s: volStats(p) })).filter(({ p }) => {
    const g = p.profile.grupo, ac = p.acts || [];
    return agOk(p.profile, f) && (!f.g || g === f.g) && (!f.p || p.profile.prov === f.p || ac.some(a => a.prov === f.p)) && (!f.s || ac.some(a => situ(g, a)[0] === f.s)) && (!f.v || ac.some(a => (a.val?.estado || 'Por validar') === f.v))
      && (!f.q || [p.profile.nome, p.profile.org, p.profile.cont, p.profile.email, p.profile.dist].join(' ').toLowerCase().includes(f.q));
  });
  const byName = (x, y) => (x.p.profile.nome || '').localeCompare(y.p.profile.nome || '', 'pt');
  L.sort(o === 'nome' ? byName : o === 'acts' ? (x, y) => y.s.n - x.s.n || byName(x, y) : o === 'sem' ? (x, y) => x.s.n - y.s.n || byName(x, y)
    : (x, y) => y.s.todo - x.s.todo || y.s.val - x.s.val || byName(x, y));
  let h = `<thead><tr><th>Voluntário</th><th>Província</th><th>Contactos</th><th class="num">Planif.</th><th class="num">Realiz.</th><th class="num">Completas</th><th class="num">Pendentes</th><th class="num">Por validar</th><th>Próxima</th></tr></thead><tbody>`;
  if (!L.length) h += `<tr><td colspan="9" style="color:var(--mute);padding:24px 8px">${ppl.length ? 'Nenhum voluntário corresponde aos filtros.' : 'Ainda ninguém se registou.'}</td></tr>`;
  for (const { p, s } of L) {
    const w = k => (s.n ? Math.max(0, k) / s.n * 100 : 0).toFixed(1);
    const tip = `${s.comp} relatadas · ${s.todo} por relatar · ${Math.max(0, s.n - s.comp - s.todo)} por realizar`;
    h += `<tr class="vx" data-v="${esc(p.uid)}" tabindex="0" title="Ver as actividades de ${esc(p.profile.nome)}"><td><b>${esc(p.profile.nome)}</b> ${agChip(p.profile)}<br><small style="color:var(--mute)">${esc([G[p.profile.grupo]?.n, p.profile.org].filter(Boolean).join(' · '))}</small>`
      + (s.n ? `<div class="vbar" title="${esc(tip)}"><i class="v-ok" style="width:${w(s.comp)}%"></i><i class="v-warn" style="width:${w(s.todo)}%"></i><i class="v-plan" style="width:${w(s.n - s.comp - s.todo)}%"></i></div>` : '')
      + `</td><td>${esc([p.profile.dist, p.profile.prov].filter(Boolean).join(', '))}</td><td>${contactos(p.profile)}</td><td class="num">${s.n}</td><td class="num">${s.done}</td><td class="num">${s.comp}</td>`
      + `<td class="num"><span class="pend${s.todo ? '' : ' zero'}">${s.todo}</span></td><td class="num">${s.val}</td><td>${s.next ? esc(dshort(s.next)) : '–'}</td></tr>`;
  }
  $('#a-vol').innerHTML = h + '</tbody>';
}
function volHead(p) {
  const s = volStats(p), g = p.profile.grupo;
  const rl = g === 'A' ? 'Pessoas alcançadas' : g === 'B' ? 'Audiência estimada' : 'Visualizações';
  return `<div class="vhead card">
   <div class="nav"><button class="back" id="v-back">← Todos os voluntários</button><span class="sp"></span><button class="btn sm" data-fotos="${esc(p.uid)}">Fotografias</button><button class="btn sm" data-pin="${esc(p.uid)}" data-nome="${esc(p.profile.nome)}">Repor PIN</button></div>
   <div><h2>${esc(p.profile.nome)} ${agChip(p.profile)}</h2><div class="ag-set"><label for="ag-${esc(p.uid)}">Agência responsável</label><select id="ag-${esc(p.uid)}" data-agsel="${esc(p.uid)}">${opts(AGENCIAS, p.profile.ag, 'Sem agência indicada')}</select></div><div class="meta">${esc([G[g]?.n, p.profile.org, p.profile.dist, p.profile.prov].filter(Boolean).join(' · '))}</div><div class="meta">${contactos(p.profile).replace(/<br>/g, ' · ')}</div></div>
   <div class="stats">${[[s.n, 'Planificadas'], [s.done, 'Realizadas'], [s.comp, 'Relatadas'], [s.todo, 'Por relatar'], [s.val, 'Por validar'], [fmt(s.reach), rl]].map(([n, l]) => `<div class="stat"><b>${esc(n)}</b><span>${esc(l)}</span></div>`).join('')}</div>
  </div>`;
}
function abrirVol(uid) {
  volQ = $('#fl-q').value; $('#fl-q').value = ''; avol = uid; open = null; renderAdmin();
  $('#a-vhead').scrollIntoView({ block: 'start', behavior: 'smooth' });
}
function fecharVol() { avol = null; open = null; $('#fl-q').value = volQ; renderAdmin(); }
function setMode(m) { amode = m; open = null; if (m === 'fot') gsel = null; renderAdmin(); }

/* ---------- Calendário (painel da equipa) ---------- */
// Vistas: 'sem' (semana, por defeito), 'mes' e 'lista' (dia a dia). calRef = um dia dentro do período visível.
let calVista = 'sem', calRef = null, calDia = null;
const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const dOf = k => new Date(k + 'T12:00:00');
const addD = (k, n) => { const d = dOf(k); d.setDate(d.getDate() + n); return iso(d); };
const segDe = k => { const d = dOf(k); return addD(k, -((d.getDay() + 6) % 7)); };
const MESES_L = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];
const DSEM = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
const CAMP = ['2026-11-25', '2026-12-10'];
const GCOR = { A: 'cg-a', B: 'cg-b', C: 'cg-c' };
const waNum = p => String(p.wa || p.cont || '').replace(/\D/g, '');
// Estado no calendário: realizada, prevista, por reportar (data passada sem relato), adiada/cancelada.
function calEst(a) {
  const e = a.estado || 'Planificada';
  if (e === 'Realizada') return { k: 'ok', i: '✓', l: 'Realizada' };
  if (e === 'Cancelada') return { k: 'no', i: '✕', l: 'Cancelada' };
  if (e === 'Adiada') return { k: 'no', i: '↷', l: 'Adiada' };
  if (a.data && a.data < today()) return { k: 'late', i: '!', l: 'Por reportar' };
  return { k: 'plan', i: '○', l: 'Prevista' };
}
function contas(L) { const c = { ok: 0, plan: 0, late: 0, no: 0 }; for (const x of L) c[calEst(x.a).k]++; return c; }
const resumo = (c, curto) => [c.ok && `<span class="cs ok">✓ ${c.ok}${curto ? '' : c.ok === 1 ? ' realizada' : ' realizadas'}</span>`, c.plan && `<span class="cs plan">○ ${c.plan}${curto ? '' : c.plan === 1 ? ' prevista' : ' previstas'}</span>`, c.late && `<span class="cs late">! ${c.late}${curto ? '' : ' por reportar'}</span>`, c.no && `<span class="cs no">${c.no}${curto ? '' : c.no === 1 ? ' adiada/cancelada' : ' adiadas/canceladas'}</span>`].filter(Boolean).join('');
// Voluntários diferentes na mesma província no mesmo dia: oportunidade de coordenação.
function coordDia(lista) {
  const porProv = {};
  for (const x of lista) { if ((calEst(x.a).k) === 'no') continue; const k = x.a.prov || 'Sem província'; (porProv[k] ||= new Map()).set(x.p.uid, x.p); }
  return Object.entries(porProv).filter(([, m]) => m.size > 1).map(([prov, m]) => ({ prov, ppl: [...m.values()] }));
}
const nomeCurto = p => { const n = (p.profile.nome || '').trim().split(/\s+/); return n.length > 1 ? `${n[0]} ${n[n.length - 1]}` : n[0] || ''; };
// Cartão de actividade (semana e lista).
function calCard(x, compacto) {
  const e = calEst(x.a), ev = (x.a.ev || []).length;
  return `<button type="button" class="cc-card st-${e.k} ${GCOR[x.g] || ''}" data-cact="${esc(x.a.id)}" data-cdia="${esc(x.a.data)}">
    <span class="cc-top"><span class="cc-h">${esc(x.a.ini || '--:--')}${x.a.fim ? '–' + esc(x.a.fim) : ''}</span><span class="cc-st">${e.i} ${e.l}</span></span>
    <span class="cc-t">${esc(x.a.titulo || x.a.tipo)}</span>
    ${compacto ? '' : `<span class="cc-m">${esc(x.a.tipo)}</span>`}
    <span class="cc-m">${esc([x.a.local, x.a.prov].filter(Boolean).join(' · '))}</span>
    <span class="cc-p"><i></i>${esc(nomeCurto(x.p))}${x.a.emgrupo && x.a.membros?.length ? ` <small>+${x.a.membros.length}</small>` : ''}${ev ? `<small class="cc-ev">${ev} evid.</small>` : ''}</span>
  </button>`;
}
function renderCal(f) {
  const hoje = today();
  if (!calRef) calRef = hoje < CAMP[0] ? CAMP[0] : hoje;
  const F = rows().filter(x => actMatch(x, { ...f, sel: null }));
  const porDia = {}; let semData = 0;
  for (const x of F) { if (x.a.data) (porDia[x.a.data] ||= []).push(x); else semData++; }
  for (const k in porDia) porDia[k].sort((x, y) => (x.a.ini || '99').localeCompare(y.a.ini || '99'));
  // Período visível
  let ini, fim, titulo;
  if (calVista === 'sem') {
    ini = segDe(calRef); fim = addD(ini, 6);
    const a = dOf(ini), b = dOf(fim);
    titulo = a.getMonth() === b.getMonth() ? `${a.getDate()}–${b.getDate()} ${MESES_L[b.getMonth()]} ${b.getFullYear()}` : `${a.getDate()} ${MESES[a.getMonth()]} – ${b.getDate()} ${MESES[b.getMonth()]} ${b.getFullYear()}`;
  } else {
    const d = dOf(calRef); ini = iso(new Date(d.getFullYear(), d.getMonth(), 1)); fim = iso(new Date(d.getFullYear(), d.getMonth() + 1, 0));
    titulo = `${MESES_L[d.getMonth()]} ${d.getFullYear()}`;
  }
  const noPer = Object.keys(porDia).filter(k => k >= ini && k <= fim).sort();
  const tot = contas(noPer.flatMap(k => porDia[k]));
  if (!calDia || calDia < ini || calDia > fim) calDia = hoje >= ini && hoje <= fim ? hoje : noPer[0] || ini;
  let h = `<div class="cal-top"><div class="cal-nav"><button class="btn sm" data-cm="-1" aria-label="${calVista === 'sem' ? 'Semana anterior' : 'Mês anterior'}">‹</button><h2>${titulo}</h2><button class="btn sm" data-cm="1" aria-label="${calVista === 'sem' ? 'Semana seguinte' : 'Mês seguinte'}">›</button><button class="btn sm" data-cm="0">Hoje</button></div>
    <div class="seg" role="tablist" aria-label="Vista do calendário">${[['sem', 'Semana'], ['mes', 'Mês'], ['lista', 'Lista dia a dia']].map(([k, l]) => `<button role="tab" data-cv="${k}" aria-selected="${calVista === k}">${l}</button>`).join('')}</div></div>
   <div class="cal-dl"><button class="btn sm pdf" data-cpdf>Descarregar calendário (PDF)</button><button class="btn sm" data-cics>Exportar para Outlook / Google (.ics)</button></div>
   <div class="cal-sum"><b>${noPer.reduce((s, k) => s + porDia[k].length, 0)} actividades ${calVista === 'sem' ? 'nesta semana' : 'neste mês'}</b>${resumo(tot)}${semData ? `<button class="linkbtn" data-semdata>${semData} sem data</button>` : ''}</div>
   <div class="cal-leg"><span><i class="lg st-ok"></i>Realizada</span><span><i class="lg st-plan"></i>Prevista</span><span><i class="lg st-late"></i>Por reportar (data já passou)</span><span><i class="lg st-no"></i>Adiada / cancelada</span><span class="sepl"></span><span><i class="dot cg-a"></i>Mobilização comunitária</span><span><i class="dot cg-b"></i>Jornalistas</span><span><i class="dot cg-c"></i>Influenciadores</span><span><i class="dot cg-k"></i>Possível coordenação</span></div>`;
  const cabDia = (k, L, co) => { const d = dOf(k); return `<button type="button" class="wd-h${k === hoje ? ' hoje' : ''}${k === calDia ? ' sel' : ''}" data-dia="${k}"><span class="wd-n">${DSEM[d.getDay()]} <b>${d.getDate()}</b> ${MESES[d.getMonth()]}${co.length ? ' <span class="k" title="Vários voluntários na mesma província">●</span>' : ''}</span><span class="wd-c">${L.length ? resumo(contas(L), true) : '<span class="cs vazio">sem actividades</span>'}</span></button>`; };
  if (calVista === 'sem') {
    h += '<div class="wk">';
    for (let i = 0; i < 7; i++) {
      const k = addD(ini, i), L = porDia[k] || [], co = coordDia(L);
      h += `<section class="wd${k >= CAMP[0] && k <= CAMP[1] ? ' camp' : ''}${k === calDia ? ' sel' : ''}" aria-label="${esc(dlabel(k))}">${cabDia(k, L, co)}<div class="wd-l">${L.map(x => calCard(x, true)).join('')}</div></section>`;
    }
    h += '</div>';
  } else if (calVista === 'mes') {
    const off = (dOf(ini).getDay() + 6) % 7, dias = dOf(fim).getDate();
    h += `<div class="cal"><div class="cal-h">${['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'].map(d => `<div>${d}</div>`).join('')}</div><div class="cal-g">`;
    for (let i = 0; i < off; i++) h += '<div class="cal-d vazio" aria-hidden="true"></div>';
    for (let d = 1; d <= dias; d++) {
      const k = addD(ini, d - 1), L = porDia[k] || [], co = coordDia(L), c = contas(L);
      h += `<button type="button" class="cal-d${k === hoje ? ' hoje' : ''}${k === calDia ? ' sel' : ''}${k >= CAMP[0] && k <= CAMP[1] ? ' camp' : ''}" data-dia="${k}" aria-label="${esc(dlabel(k))}: ${L.length} actividades">
        <span class="cal-n"><span class="n">${d}</span>${co.length ? '<span class="k">●</span>' : ''}<span class="cal-c">${resumo(c, true)}</span></span>
        <span class="ev-l">${L.slice(0, 4).map(x => { const e = calEst(x.a); return `<span class="ci st-${e.k} ${GCOR[x.g] || ''}"><b>${e.i}</b> ${esc(x.a.ini || '')} ${esc(x.a.titulo || x.a.tipo)}<small>${esc(nomeCurto(x.p))}</small></span>`; }).join('')}${L.length > 4 ? `<span class="mais">+${L.length - 4} mais</span>` : ''}</span></button>`;
    }
    h += '</div></div>';
  } else {
    h += noPer.length ? `<div class="ag">${noPer.map(k => { const L = porDia[k], co = coordDia(L); return `<section class="ag-d${k === hoje ? ' hoje' : ''}">${cabDia(k, L, co)}<div class="ag-l">${L.map(x => calCard(x, false)).join('')}</div></section>`; }).join('')}</div>` : '<p class="note">Nenhuma actividade com data neste mês.</p>';
  }
  // Detalhe do dia escolhido (semana e mês)
  if (calVista !== 'lista') {
    const L = porDia[calDia] || [], co = coordDia(L);
    h += `<section class="cal-dia card" aria-live="polite"><h3>${esc(dlabel(calDia))} <small>· ${L.length} ${L.length === 1 ? 'actividade' : 'actividades'}</small> ${resumo(contas(L))}</h3>`;
    if (co.length) h += `<div class="coord"><h4>Possível coordenação</h4><p>Estes voluntários têm actividades no mesmo dia e na mesma província. Pode pô-los em contacto para coordenarem ou juntarem esforços.</p>${co.map(c => `<div class="coord-p"><b>${esc(c.prov)}</b> · ${c.ppl.length} voluntários
       <ul>${c.ppl.map(p => `<li><span>${esc(p.profile.nome)} <small>(${esc(G[p.profile.grupo]?.n || '')})</small></span> <span class="cc2">Tel. ${esc(telFmt(p.profile.cont))}${waNum(p.profile).length >= 9 ? ` · <a class="wa" href="https://wa.me/${esc(waNum(p.profile))}" target="_blank" rel="noopener">WhatsApp</a>` : ''}</span></li>`).join('')}</ul>
       <button class="btn sm" data-copia="${esc(c.ppl.map(p => `${p.profile.nome} (${G[p.profile.grupo]?.n || ''}) – ${telFmt(p.profile.cont)}`).join('\n'))}" data-cprov="${esc(c.prov)}">Copiar contactos do grupo</button></div>`).join('')}</div>`;
    h += L.length ? `<ul class="cal-list">${L.map(x => { const e = calEst(x.a), r = x.a.r || {}; return `<li class="st-${e.k} ${GCOR[x.g] || ''}" id="cl-${esc(x.a.id)}"><div class="hr">${esc(x.a.ini || '--:--')}<small>${esc(x.a.fim ? 'até ' + x.a.fim : '')}</small></div><div>
       <b>${esc(x.a.titulo || x.a.tipo)}</b> <span class="cs ${e.k}">${e.i} ${e.l}</span>${x.a.estado === 'Realizada' && !complete(x.g, x.a) ? ' <span class="cs late">sem relato</span>' : ''}${chipGrupo(x.a)}
       <div class="m">${esc(x.a.tipo)} · ${esc([x.a.local, x.a.dist, x.a.prov].filter(Boolean).join(', '))}</div>
       <div class="m"><b>${esc(x.p.profile.nome)}</b> · ${esc(G[x.g]?.n || '')} · Tel. ${esc(telFmt(x.p.profile.cont))}${waNum(x.p.profile).length >= 9 ? ` · <a class="wa" href="https://wa.me/${esc(waNum(x.p.profile))}" target="_blank" rel="noopener">WhatsApp</a>` : ''}</div>
       ${x.a.emgrupo && x.a.membros?.length ? `<div class="m">Em grupo com: ${esc(membrosTxt(x.a))}</div>` : ''}
       ${x.a.estado === 'Realizada' ? `<div class="m"><b>Resultado:</b> ${x.a.estado === 'Realizada' ? fmt(reach(x.g, x.a)) + ' ' + (x.g === 'A' ? 'pessoas alcançadas' : x.g === 'B' ? 'de audiência' : 'visualizações') : ''}${r.desc ? ' · ' + esc(r.desc.length > 220 ? r.desc.slice(0, 220) + '…' : r.desc) : ''}</div>${evStrip(x.a.ev, 6, 'tiny')}` : ''}
       <div class="row" style="margin-top:6px"><button class="btn sm" data-cver="${esc(x.a.id)}">Ver detalhe e validar</button><button class="btn sm" data-ficha="${esc(x.p.uid)}">Ficha do voluntário</button></div></div></li>`; }).join('')}</ul>`
      : '<p style="color:var(--mute);margin:8px 0 0">Nenhuma actividade neste dia.</p>';
    h += '</section>';
  }
  $('#a-cal').innerHTML = h;
  calPer = { ini, fim, titulo, porDia, F };
}
let calPer = null;
// Calendário em PDF: período visível (semana ou mês), dia a dia, com estado e contactos.
async function calPDF() {
  if (!calPer) return;
  const { ini, fim, titulo, porDia } = calPer, dias = Object.keys(porDia).filter(k => k >= ini && k <= fim).sort();
  toast('A preparar o PDF…');
  try {
    const [{ jsPDF }, { default: autoTable }, logo] = await Promise.all([import('jspdf'), import('jspdf-autotable'), logoData()]);
    const doc = pdfTr(new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' }));
    const W = doc.internal.pageSize.getWidth(), H = doc.internal.pageSize.getHeight(), M = 12;
    const cab = () => {
      doc.setFillColor(...PDF_LARANJA); doc.rect(0, 0, W, 3, 'F');
      if (logo) { const h = 13, w = h * logo.w / logo.h; doc.addImage(logo.url, 'PNG', M, 6, w, h); }
      doc.setTextColor(...PDF_TINTA); doc.setFont('helvetica', 'bold'); doc.setFontSize(14); doc.text('Calendário das actividades', W - M, 11, { align: 'right' });
      doc.setTextColor(...PDF_CINZA); doc.setFont('helvetica', 'normal'); doc.setFontSize(9); doc.text(titulo, W - M, 16.5, { align: 'right' });
      doc.setDrawColor(219, 229, 237); doc.setLineWidth(0.3); doc.line(M, 22, W - M, 22);
    };
    cab();
    const f = filtros(), ft = [f.a && (f.a === SEM_AG ? 'Sem agência indicada' : f.a), f.g && G[f.g]?.n, f.p, f.s, f.v, f.q && `pesquisa “${f.q}”`].filter(Boolean);
    doc.setTextColor(...PDF_TINTA); doc.setFontSize(10); doc.text('Todas as actividades' + (ft.length ? ' · Filtros: ' + ft.join(' · ') : ''), M, 28);
    const L = dias.flatMap(k => porDia[k]), c = contas(L);
    const resumo = [['Actividades', L.length], ['Realizadas', c.ok], ['Planificadas', c.plan], ['Por reportar', c.late], ['Adiadas / canceladas', c.no]];
    const bw = (W - 2 * M - (resumo.length - 1) * 3) / resumo.length;
    resumo.forEach(([l, v], i) => {
      const x = M + i * (bw + 3);
      doc.setFillColor(244, 248, 251); doc.setDrawColor(219, 229, 237); doc.roundedRect(x, 32, bw, 15, 1.5, 1.5, 'FD');
      doc.setFillColor(...PDF_LARANJA); doc.rect(x, 32, bw, 0.9, 'F');
      doc.setTextColor(...PDF_TINTA); doc.setFont('helvetica', 'bold'); doc.setFontSize(13); doc.text(String(v), x + 3, 40);
      doc.setTextColor(...PDF_CINZA); doc.setFont('helvetica', 'normal'); doc.setFontSize(7.5); doc.text(l, x + 3, 44.5);
    });
    const COR = { ok: [30, 122, 60], plan: [29, 95, 145], late: [154, 91, 0], no: [107, 118, 128] };
    const head = [['Hora', 'Estado', 'Actividade', 'Voluntário', 'Local', 'Contacto']], body = [];
    for (const k of dias) {
      const D = porDia[k], cc = contas(D), co = coordDia(D);
      const tot = [cc.ok && `${cc.ok} ${cc.ok === 1 ? 'realizada' : 'realizadas'}`, cc.plan && `${cc.plan} ${cc.plan === 1 ? 'prevista' : 'previstas'}`, cc.late && `${cc.late} por reportar`, cc.no && `${cc.no} ${cc.no === 1 ? 'adiada/cancelada' : 'adiadas/canceladas'}`].filter(Boolean).join(' · ');
      body.push([{ content: `${dlabel(k)} · ${D.length} ${D.length === 1 ? 'actividade' : 'actividades'}${tot ? ' · ' + tot : ''}${co.length ? ' · Possível coordenação: ' + co.map(x => x.prov).join(', ') : ''}`, colSpan: 6, styles: { fillColor: [253, 238, 226], fontStyle: 'bold', fontSize: 9, textColor: PDF_TINTA } }]);
      for (const x of D) {
        const e = calEst(x.a);
        body.push([`${x.a.ini || '--:--'}${x.a.fim ? '–' + x.a.fim : ''}`, { content: e.l, styles: { textColor: COR[e.k], fontStyle: 'bold' } },
          `${txt(x.a.titulo) || txt(x.a.tipo)}\n${txt(x.a.tipo)}${x.a.emgrupo && x.a.membros?.length ? '\nEm grupo com: ' + membrosTxt(x.a) : ''}`,
          `${txt(x.p.profile.nome)}\n${G[x.g]?.n || ''}`, [txt(x.a.local), [x.a.dist, x.a.prov].filter(Boolean).join(', ')].filter(Boolean).join('\n'),
          [telFmt(x.p.profile.cont), x.p.profile.email].filter(Boolean).join('\n')]);
      }
    }
    if (!body.length) body.push([{ content: 'Não há actividades para mostrar.', colSpan: 6, styles: { halign: 'center', textColor: PDF_CINZA } }]);
    autoTable(doc, {
      head: trRows(head), body: trRows(body), startY: 52, margin: { top: 27, left: M, right: M, bottom: 14 },
      columnStyles: { 0: { cellWidth: 22 }, 1: { cellWidth: 26 }, 3: { cellWidth: 52 }, 4: { cellWidth: 52 }, 5: { cellWidth: 38 } },
      styles: { font: 'helvetica', fontSize: 8, cellPadding: 1.8, textColor: PDF_TINTA, lineColor: [219, 229, 237], lineWidth: 0.2, valign: 'top', overflow: 'linebreak' },
      headStyles: { fillColor: PDF_LARANJA_T, textColor: PDF_TINTA, fontStyle: 'bold', fontSize: 8.5 },
      didDrawPage: d => { if (d.pageNumber > 1) cab(); }, rowPageBreak: 'avoid',
    });
    const n = doc.getNumberOfPages();
    for (let i = 1; i <= n; i++) {
      doc.setPage(i); doc.setFontSize(7.5); doc.setTextColor(...PDF_CINZA); doc.setFont('helvetica', 'normal');
      doc.text(`ONU Mulheres Moçambique · Gerado em ${hoje()}`, M, H - 7);
      doc.text(`Página ${i} de ${n}`, W - M, H - 7, { align: 'right' });
    }
    doc.save(lang() === 'en' ? `16 days calendar ${ini} to ${fim}.pdf` : `16 dias calendario ${ini} a ${fim}.pdf`);
    toast('Calendário descarregado.');
  } catch (e) { console.error(e); toast('Não foi possível criar o PDF. Tente novamente.', true); }
}
// Ficheiro .ics com todas as actividades com data (segue os filtros), para importar no Outlook ou Google Calendar.
function calICS() {
  if (!calPer) return;
  const L = calPer.F.filter(x => /^\d{4}-\d{2}-\d{2}$/.test(x.a.data || ''));
  if (!L.length) return toast('Não há actividades com data para exportar.', true);
  const e = v => String(v ?? '').replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/([,;])/g, '\\$1');
  const fold = l => { const o = []; let s = l; while (s.length > 74) { o.push(s.slice(0, 74)); s = ' ' + s.slice(74); } o.push(s); return o.join('\r\n'); };
  const d8 = d => d.replace(/-/g, ''), t6 = t => t.replace(':', '') + '00';
  const agora = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
  const out = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//ONU Mulheres Mocambique//16 Dias 2026//PT', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'X-WR-CALNAME:' + e(tr('16 Dias de Activismo 2026')), 'X-WR-TIMEZONE:Africa/Maputo', 'BEGIN:VTIMEZONE', 'TZID:Africa/Maputo', 'BEGIN:STANDARD', 'DTSTART:19700101T000000', 'TZOFFSETFROM:+0200', 'TZOFFSETTO:+0200', 'TZNAME:CAT', 'END:STANDARD', 'END:VTIMEZONE'];
  for (const x of L) {
    const a = x.a, est = calEst(a), ini = a.ini && /^\d{2}:\d{2}$/.test(a.ini);
    let fimT = a.fim && /^\d{2}:\d{2}$/.test(a.fim) && a.fim > a.ini ? a.fim : null;
    if (ini && !fimT) { const [h, m] = a.ini.split(':').map(Number); fimT = `${String(Math.min(h + 1, 23)).padStart(2, '0')}:${String(m).padStart(2, '0')}`; }
    const desc = [tr(a.tipo), `${tr('Estado')}: ${tr(est.l)}`, `${tr('Voluntário')}: ${x.p.profile.nome} (${tr(G[x.g]?.n || '')})`, `Tel. ${telFmt(x.p.profile.cont)}`, a.emgrupo && a.membros?.length ? `${tr('Membros do grupo:')} ${membrosTxt(a)}` : '', a.publico ? `${tr('Público-alvo:')} ${a.publico}` : ''].filter(Boolean).join('\n');
    out.push('BEGIN:VEVENT', `UID:${a.id}@onu16dias`, `DTSTAMP:${agora}`,
      ...(ini ? [`DTSTART;TZID=Africa/Maputo:${d8(a.data)}T${t6(a.ini)}`, `DTEND;TZID=Africa/Maputo:${d8(a.data)}T${t6(fimT)}`] : [`DTSTART;VALUE=DATE:${d8(a.data)}`, `DTEND;VALUE=DATE:${d8(addD(a.data, 1))}`]),
      fold('SUMMARY:' + e(`${a.titulo || tr(a.tipo)} – ${x.p.profile.nome}`)), fold('LOCATION:' + e([a.local, a.dist, tr(a.prov)].filter(Boolean).join(', '))), fold('DESCRIPTION:' + e(desc)),
      `STATUS:${a.estado === 'Cancelada' ? 'CANCELLED' : 'CONFIRMED'}`, 'END:VEVENT');
  }
  out.push('END:VCALENDAR');
  const blob = new Blob([out.join('\r\n') + '\r\n'], { type: 'text/calendar;charset=utf-8' }), url = URL.createObjectURL(blob), lk = document.createElement('a');
  lk.href = url; lk.download = lang() === 'en' ? '16 days calendar.ics' : '16 dias calendario.ics'; document.body.appendChild(lk); lk.click(); lk.remove(); setTimeout(() => URL.revokeObjectURL(url), 2000);
  toast('Calendário descarregado.');
}
function calClick(e) {
  const vv = e.target.closest('[data-cv]'); if (vv) { calVista = vv.dataset.cv; return renderAdmin(); }
  if (e.target.closest('[data-cpdf]')) return calPDF();
  if (e.target.closest('[data-cics]')) return calICS();
  const m = e.target.closest('[data-cm]');
  if (m) {
    const v = +m.dataset.cm;
    if (!v) { calRef = today(); calDia = today(); }
    else if (calVista === 'sem') calRef = addD(segDe(calRef), 7 * v);
    else { const d = dOf(calRef); calRef = iso(new Date(d.getFullYear(), d.getMonth() + v, 1)); }
    return renderAdmin();
  }
  const ca = e.target.closest('[data-cact]');
  if (ca) {
    if (calVista === 'lista') { amode = 'all'; open = ca.dataset.cact; renderAdmin(); $(`#a-tab tr.x[data-k="${CSS.escape(open)}"]`)?.scrollIntoView({ behavior: 'smooth', block: 'center' }); return; }
    calDia = ca.dataset.cdia; renderAdmin(); const li = document.getElementById('cl-' + ca.dataset.cact); li?.scrollIntoView({ behavior: 'smooth', block: 'center' }); li?.classList.add('flash'); setTimeout(() => li?.classList.remove('flash'), 1600); return;
  }
  const d = e.target.closest('[data-dia]');
  if (d) { calDia = d.dataset.dia; renderAdmin(); $('#a-cal .cal-dia')?.scrollIntoView({ behavior: 'smooth', block: 'start' }); return; }
  const c = e.target.closest('[data-copia]');
  if (c) { navigator.clipboard?.writeText(`Coordenação – ${dlabel(calDia)} – ${c.dataset.cprov}\n${c.dataset.copia}`).then(() => toast('Contactos copiados. Pode colá-los numa mensagem ou grupo de WhatsApp.'), () => toast('Não foi possível copiar.', true)); return; }
  const v = e.target.closest('[data-cver]');
  if (v) { amode = 'all'; open = v.dataset.cver; renderAdmin(); $(`#a-tab tr.x[data-k="${CSS.escape(open)}"]`)?.scrollIntoView({ behavior: 'smooth', block: 'center' }); return; }
  const fi = e.target.closest('[data-ficha]'); if (fi) { amode = 'vol'; abrirVol(fi.dataset.ficha); return; }
  if (e.target.closest('[data-semdata]')) { amode = 'all'; renderAdmin(); }
}
// ZIP simples (sem compressão: fotos e vídeos já vêm comprimidos), feito no navegador.
let galZip = {};
const CRC_T = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
function crc32(b) { let c = 0xFFFFFFFF; for (let i = 0; i < b.length; i++) c = CRC_T[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }
function fazerZip(fich) {
  const enc = new TextEncoder(), partes = [], central = []; let off = 0;
  for (const { nome, dados } of fich) {
    const n = enc.encode(nome), crc = crc32(dados), lh = new DataView(new ArrayBuffer(30));
    lh.setUint32(0, 0x04034b50, true); lh.setUint16(4, 20, true); lh.setUint16(6, 0x0800, true); lh.setUint32(14, crc, true);
    lh.setUint32(18, dados.length, true); lh.setUint32(22, dados.length, true); lh.setUint16(26, n.length, true);
    partes.push(lh, n, dados);
    const ch = new DataView(new ArrayBuffer(46));
    ch.setUint32(0, 0x02014b50, true); ch.setUint16(4, 20, true); ch.setUint16(6, 20, true); ch.setUint16(8, 0x0800, true); ch.setUint32(16, crc, true);
    ch.setUint32(20, dados.length, true); ch.setUint32(24, dados.length, true); ch.setUint16(28, n.length, true); ch.setUint32(42, off, true);
    central.push(ch, n); off += 30 + n.length + dados.length;
  }
  const tam = central.reduce((s, x) => s + x.byteLength, 0), fim = new DataView(new ArrayBuffer(22));
  fim.setUint32(0, 0x06054b50, true); fim.setUint16(8, fich.length, true); fim.setUint16(10, fich.length, true); fim.setUint32(12, tam, true); fim.setUint32(16, off, true);
  return new Blob([...partes, ...central, fim], { type: 'application/zip' });
}
const EXT = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/heic': 'heic', 'image/heif': 'heif', 'video/mp4': 'mp4', 'video/quicktime': 'mov', 'video/webm': 'webm' };
const nomeLimpo = t => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\w.-]+/g, '_').replace(/_+/g, '_').slice(0, 60);
async function descarregarZip(chave, btn) {
  const itens = galZip[chave] || []; if (!itens.length) return;
  const txt0 = btn.textContent; btn.disabled = true; const fich = [], usados = new Set(); let falhas = 0;
  for (const [i, { e, a, p }] of itens.entries()) {
    btn.textContent = `A preparar ${i + 1} de ${itens.length}…`;
    try {
      const r = await fetch(safeHref(e.url).replace(/&amp;/g, '&')); if (!r.ok) throw 0;
      let nome = `${nomeLimpo(p.nome)}/${a.data || 'sem-data'}_${nomeLimpo(a.titulo || a.tipo)}_${i + 1}.${EXT[e.type] || (e.nome || '').split('.').pop() || 'bin'}`;
      while (usados.has(nome)) nome = nome.replace(/(\.\w+)$/, '_b$1'); usados.add(nome);
      fich.push({ nome, dados: new Uint8Array(await r.arrayBuffer()) });
    } catch { falhas++; }
  }
  btn.textContent = txt0; btn.disabled = false;
  if (!fich.length) return toast('Não foi possível descarregar as fotografias.', true);
  const url = URL.createObjectURL(fazerZip(fich)), aEl = document.createElement('a');
  aEl.href = url; aEl.download = `16dias_fotografias_${chave === '__todos' ? 'todas' : nomeLimpo(itens[0].p.nome)}_${today()}.zip`;
  document.body.appendChild(aEl); aEl.click(); aEl.remove(); setTimeout(() => URL.revokeObjectURL(url), 60000);
  toast(falhas ? `ZIP com ${fich.length} ficheiros (${falhas} não foram descarregados).` : `ZIP com ${fich.length} ficheiros descarregado.`);
}
// Galeria: fotografias e vídeos das evidências, agrupados por participante (segue os filtros do painel).
function renderGal(f) {
  const fotoOuVideo = e => ['img', 'heic', 'video'].includes(evKind(e.type));
  const by = new Map();
  for (const x of rows()) {
    if (gsel && x.p.uid !== gsel) continue;
    if (!actMatch(x, { ...f, sel: null })) continue;
    for (const e of x.a.ev || []) if (fotoOuVideo(e)) {
      if (!by.has(x.p.uid)) by.set(x.p.uid, { p: x.p, items: [] });
      by.get(x.p.uid).items.push({ e, a: x.a });
    }
  }
  const L = [...by.values()].sort((x, y) => (x.p.profile.nome || '').localeCompare(y.p.profile.nome || '', 'pt'));
  const total = L.reduce((n, g) => n + g.items.length, 0), so = gsel && all.find(p => p.uid === gsel);
  let h = `<div class="gal-top"><span>${total} ${total === 1 ? 'fotografia ou vídeo' : 'fotografias e vídeos'}${L.length ? ` de ${L.length} ${L.length === 1 ? 'participante' : 'participantes'}` : ''}</span>`
    + (so ? `<button class="chipx" data-gx>Só ${esc(so.profile.nome)} ✕</button>` : '') + `<span class="sp"></span><span>Clique numa imagem para a ver em grande; use ← → para passar.</span>${total ? `<button class="btn sm" data-zip="__todos">Descarregar todas (ZIP)</button>` : ''}</div>`;
  galZip = { __todos: L.flatMap(g => g.items.map(i => ({ ...i, p: g.p.profile }))) };
  if (!L.length) h += `<div class="empty"><p>${rows().some(x => (x.a.ev || []).some(fotoOuVideo)) ? 'Nenhuma fotografia corresponde aos filtros.' : 'Ainda não foram carregadas fotografias.'}</p></div>`;
  for (const g of L) {
    g.items.sort((x, y) => ((x.a.data || '9') + (x.a.ini || '')).localeCompare((y.a.data || '9') + (y.a.ini || '')));
    const pr = g.p.profile;
    h += `<section class="gal"><div class="gal-h"><b>${esc(pr.nome)}</b><span class="m">${esc([G[pr.grupo]?.n, pr.org, pr.prov].filter(Boolean).join(' · '))} · ${g.items.length} ${g.items.length === 1 ? 'ficheiro' : 'ficheiros'}</span><span class="sp"></span><button class="linkbtn" data-ficha="${esc(g.p.uid)}">Ver ficha</button><button class="linkbtn" data-zip="${esc(g.p.uid)}">Descarregar (ZIP)</button></div>`
      + `<div class="evs gal-grid">${g.items.map(({ e, a }) => `<figure class="ev">${evLink(e, [pr.nome, a.titulo, a.data && dshort(a.data), EVK[e.k]].filter(Boolean).join(' · '))}<figcaption>${esc(a.titulo || a.tipo)}<br><small>${esc([a.data && dshort(a.data), a.local].filter(Boolean).join(' · '))} · ${esc(EVK[e.k] || '')}</small><br><a class="dl1" href="${safeHref(e.url)}&amp;dl=1" download>Descarregar</a></figcaption></figure>`).join('')}</div></section>`;
    galZip[g.p.uid] = g.items.map(i => ({ ...i, p: pr }));
  }
  $('#a-gal').innerHTML = h;
}


/* ---------- Colaboração: por província e, dentro de cada província, por tema / tipo de actividade ---------- */
const GL = { A: 'Comunitário', B: 'Jornalista', C: 'Influenciador' };
// Temas, a partir do título e do tipo da actividade (a primeira correspondência conta).
const TEMAS = [['Violência digital', /digital|online|redes sociais|internet|v[ií]deo|reel|podcast|stories|photo|faixa|desaprend|discordo/i], ['Homens e rapazes / masculinidades', /homem|homens|rapazes|masculin|barbearia|barbshop|bar talk|aliados/i], ['Assédio', /ass[eé]dio/i], ['Denúncia e apoio às sobreviventes', /den[uú]nci|sobreviv|apoi|encaminh|\bPRM\b|mecanism|ajudar sem julgar|escutar/i], ['Uniões prematuras', /prematur|casamento/i], ['Direitos e economia das mulheres', /direito|econ[oó]mic|informal|neg[oó]cio|poupan|decis|igualdade/i], ['Impunidade e silêncio', /impunidade|sil[eê]ncio/i], ['Juventude e escolas', /juvent|jove|estudant|alunos|universit|adolesc|escola|professor/i], ['Violência doméstica / psicológica', /dom[eé]stic|psicol|emocional|feminic/i]];
const temaDe = a => (TEMAS.find(([, re]) => re.test(`${a.titulo || ''} ${a.tipo || ''}`)) || ['VBG em geral / sensibilização'])[0];
const curto = n => { const w = String(n || '').trim().split(/\s+/); return w.length > 1 ? `${w[0]} ${w[w.length - 1]}` : (w[0] || ''); };
const MES3 = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
const dCurta = d => `${Number(d.slice(8))} ${MES3[Number(d.slice(5, 7)) - 1]}`;
const intervalo = ds => { const l = ds.filter(Boolean).sort(); if (!l.length) return ''; return l[0] === l[l.length - 1] ? dCurta(l[0]) : `${dCurta(l[0])}–${dCurta(l[l.length - 1])}`; };
function colDados(f) {
  const ativo = a => !['Cancelada'].includes(a.estado);
  const pessoaOk = pr => agOk(pr, f) && (!f.g || pr.grupo === f.g)
    && (!f.q || [pr.nome, pr.org, pr.dist].join(' ').toLowerCase().includes(f.q));
  const prov = new Map(); // província -> { pessoas: Map(uid -> p), acts: [{p, a}] }
  const box = k => { if (!prov.has(k)) prov.set(k, { pessoas: new Map(), acts: [] }); return prov.get(k); };
  for (const p of all) {
    const pr = p.profile; if (!pessoaOk(pr)) continue;
    if (pr.prov && (!f.p || pr.prov === f.p)) box(pr.prov).pessoas.set(p.uid, p);
    for (const a of p.acts || []) {
      if (!ativo(a)) continue;
      const k = a.prov || pr.prov; if (!k || (f.p && k !== f.p)) continue;
      const b = box(k); b.pessoas.set(p.uid, p); b.acts.push({ p, a });
    }
  }
  const L = [...prov.entries()].map(([k, b]) => {
    const temas = new Map();
    for (const x of b.acts) { const t = temaDe(x.a); if (!temas.has(t)) temas.set(t, []); temas.get(t).push(x); }
    const T = [...temas.entries()].map(([t, xs]) => ({ t, xs: xs.sort((x, y) => (x.a.data || '9').localeCompare(y.a.data || '9')), n: new Set(xs.map(x => x.p.uid)).size }))
      .sort((x, y) => y.n - x.n || y.xs.length - x.xs.length || x.t.localeCompare(y.t, 'pt'));
    const pes = [...b.pessoas.values()];
    // Sugestões: acção comunitária (grupo A) + jornalistas/influenciadores da mesma província para cobrir e amplificar.
    const mediaPessoas = pes.filter(p => p.profile.grupo !== 'A');
    const sug = b.acts.filter(x => x.p.profile.grupo === 'A' && x.a.estado !== 'Realizada' && (!x.a.data || x.a.data >= today()))
      .sort((x, y) => (x.a.data || '9').localeCompare(y.a.data || '9'))
      .map(x => ({ x, com: mediaPessoas.filter(m => m.uid !== x.p.uid) })).filter(s => s.com.length);
    return { k, pes, acts: b.acts, T, sug };
  }).filter(x => x.pes.length).sort((x, y) => y.pes.length - x.pes.length || x.k.localeCompare(y.k, 'pt'));
  return L;
}
function pessoaChip(p) {
  const pr = p.profile, n = waNum(pr);
  return `<span class="col-p ${GCOR[pr.grupo] || ''}"><button class="linkbtn" data-ficha="${esc(p.uid)}">${esc(pr.nome)}</button><small>${esc([GL[pr.grupo], pr.ag].filter(Boolean).join(' · '))}</small>${n.length >= 9 ? `<a class="wa" href="https://wa.me/${esc(n)}" target="_blank" rel="noopener" title="WhatsApp">WhatsApp</a>` : ''}</span>`;
}
function renderCol(f) {
  const L = colDados(f);
  let h = `<div class="gal-top"><span>Quem pode trabalhar em conjunto: primeiro por província, depois por tema. Segue os filtros acima.</span><span class="sp"></span><button class="btn sm pdf" data-colpdf>PDF para WhatsApp</button><button class="btn sm" data-colxls>Descarregar planilha (Excel)</button></div>`;
  if (!L.length) h += '<div class="empty"><p>Sem voluntários para os filtros escolhidos.</p></div>';
  for (const pv of L) {
    const cont = { A: 0, B: 0, C: 0 }; for (const p of pv.pes) cont[p.profile.grupo] = (cont[p.profile.grupo] || 0) + 1;
    h += `<section class="col-prov"><div class="gal-h"><b>${esc(pv.k)}</b><span class="m">${pv.pes.length} ${pv.pes.length === 1 ? 'voluntário' : 'voluntários'} · ${Object.entries(cont).filter(([, n]) => n).map(([g, n]) => `${n} ${n > 1 ? { A: 'comunitários', B: 'jornalistas', C: 'influenciadores' }[g] : GL[g].toLowerCase()}`).join(' · ')} · ${pv.acts.length} ${pv.acts.length === 1 ? 'actividade' : 'actividades'}</span></div>
      <div class="col-ps">${pv.pes.sort((x, y) => (x.profile.grupo + x.profile.nome).localeCompare(y.profile.grupo + y.profile.nome, 'pt')).map(pessoaChip).join('')}</div>`;
    if (pv.T.length) h += `<h4 class="col-h">Por tema</h4><div class="col-ts">${pv.T.map(t => `<div class="col-t${t.n > 1 ? ' junto' : ''}"><div class="col-tt">${esc(t.t)}${t.n > 1 ? ` <span class="chip c-ok">${t.n} voluntários — podem juntar-se</span>` : ''}</div>${t.xs.map(x => `<div class="col-a"><span>${esc(x.a.data ? dshort(x.a.data) : 'sem data')}</span> ${esc(x.a.titulo || x.a.tipo)} <small>— ${esc(x.p.profile.nome)}${x.a.local ? ', ' + esc(x.a.local) : ''} · ${esc(x.a.tipo || '')}</small></div>`).join('')}</div>`).join('')}</div>`;
    else h += '<p class="sec-p">Ainda sem actividades planificadas nesta província.</p>';
    h += '</section>';
  }
  $('#a-col').innerHTML = h;
}
// PDF curto para o WhatsApp: por província e por tema, cada nome abre a conversa privada da pessoa.
async function colPDF() {
  toast('A preparar o PDF…');
  try {
    const { jsPDF } = await import('jspdf');
    const doc = pdfTr(new jsPDF({ unit: 'mm', format: 'a4' }));
    const W = doc.internal.pageSize.getWidth(), H = doc.internal.pageSize.getHeight(), M = 11;
    const CORG = { A: [224, 122, 46], B: [31, 123, 191], C: [123, 79, 201] };
    let y = M;
    const nova = need => { if (y + need > H - M) { doc.addPage(); y = M; } };
    doc.setFont('helvetica', 'bold'); doc.setFontSize(14); doc.setTextColor(200, 80, 26);
    doc.text('16 Dias de Activismo 2026 — Quem faz o quê e com quem', M, y + 5); y += 9;
    doc.setFont('helvetica', 'normal'); doc.setFontSize(8.5); doc.setTextColor(...PDF_CINZA);
    doc.text(`Por província e por tema · actividades na plataforma a ${hoje()}. Toque num nome para abrir o WhatsApp privado da pessoa.`, M, y); y += 4;
    let lx = M; for (const [g, l] of [['A', 'Comunitário'], ['B', 'Jornalista'], ['C', 'Influenciador']]) { doc.setFillColor(...CORG[g]); doc.roundedRect(lx, y - 2.4, 2.6, 2.6, 0.5, 0.5, 'F'); doc.text(l, lx + 3.6, y); lx += doc.getTextWidth(tr(l)) + 9; }
    y += 2; doc.setDrawColor(242, 103, 34); doc.setLineWidth(0.7); doc.line(M, y, W - M, y); y += 5;
    const chips = pessoas => {
      doc.setFont('helvetica', 'normal'); doc.setFontSize(7.6);
      let x = M + 2; const h = 4.6;
      for (const p of pessoas) {
        const nome = curto(p.profile.nome), w = doc.getTextWidth(nome) + 5.5, n = waNum(p.profile);
        if (x + w > W - M) { x = M + 2; y += h + 1.2; }
        nova(h + 1);
        doc.setDrawColor(223, 227, 231); doc.setLineWidth(0.2); doc.setFillColor(255, 255, 255); doc.roundedRect(x, y, w, h, 1, 1, 'FD');
        doc.setFillColor(...(CORG[p.profile.grupo] || PDF_CINZA)); doc.rect(x, y, 1, h, 'F');
        doc.setTextColor(...PDF_TINTA); doc.text(nome, x + 2.4, y + 3.2);
        if (n.length >= 9) doc.link(x, y, w, h, { url: `https://wa.me/${n}` });
        x += w + 1.5;
      }
      y += h + 2;
    };
    for (const pv of colDados(filtros())) {
      nova(16);
      doc.setFillColor(253, 238, 226); doc.roundedRect(M, y, W - 2 * M, 6.5, 1.5, 1.5, 'F');
      doc.setFont('helvetica', 'bold'); doc.setFontSize(10.5); doc.setTextColor(200, 80, 26); doc.text(pv.k, M + 2, y + 4.6); const kw = doc.getTextWidth(pv.k);
      doc.setFont('helvetica', 'normal'); doc.setFontSize(8); doc.setTextColor(...PDF_CINZA);
      doc.text(`${pv.pes.length} ${pv.pes.length === 1 ? 'voluntário' : 'voluntários'} · ${pv.acts.length} ${pv.acts.length === 1 ? 'actividade' : 'actividades'}`, M + 4 + kw, y + 4.6);
      y += 9;
      for (const t of pv.T) {
        nova(10);
        doc.setFont('helvetica', 'bold'); doc.setFontSize(8.4); doc.setTextColor(...PDF_TINTA); doc.text(t.t, M + 1, y + 2);
        const lw = doc.getTextWidth(tr(t.t)); doc.setFont('helvetica', 'normal'); doc.setTextColor(...PDF_CINZA);
        doc.text(`(${intervalo(t.xs.map(x => x.a.data))})`, M + 2 + lw, y + 2); y += 3.4;
        const quem = [...new Map(t.xs.map(x => [x.p.uid, x.p])).values()].sort((a, b) => (a.profile.grupo + a.profile.nome).localeCompare(b.profile.grupo + b.profile.nome, 'pt'));
        chips(quem);
      }
      const sem = pv.pes.filter(p => !pv.acts.some(x => x.p.uid === p.uid));
      if (sem.length) { nova(10); doc.setFont('helvetica', 'bold'); doc.setFontSize(8.4); doc.setTextColor(...PDF_TINTA); doc.text('Ainda sem actividades', M + 1, y + 2); y += 3.4; chips(sem); }
      y += 2;
    }
    nova(8); doc.setFont('helvetica', 'normal'); doc.setFontSize(8); doc.setTextColor(...PDF_CINZA);
    doc.text('Quando combinarem, registem na plataforma como actividade em grupo e adicionem os colegas: onu-mulheres-16-dias.vercel.app', M, y + 3);
    doc.save(lang() === 'en' ? '16 days collaboration.pdf' : '16 dias colaboracao.pdf');
  } catch (e) { toast('Não foi possível gerar o PDF.', true); console.error(e); }
}
// Planilha (CSV com ; e acentos, abre directamente no Excel).
function colCSV() {
  const L = colDados(filtros()), linhas = [['Província', 'Tema', 'Voluntários com este tema na província', 'Tipo de actividade', 'Actividade', 'Data', 'Local', 'Voluntário', 'Grupo', 'Agência', 'WhatsApp', 'Pode colaborar com (mesma província)']];
  for (const pv of L) {
    for (const t of pv.T) for (const x of t.xs) {
      const pr = x.p.profile, outros = pv.pes.filter(o => o.uid !== x.p.uid);
      const par = pr.grupo === 'A' ? outros.filter(o => o.profile.grupo !== 'A') : outros.filter(o => o.profile.grupo === 'A');
      linhas.push([pv.k, t.t, t.n, x.a.tipo || '', x.a.titulo || '', x.a.data || '', x.a.local || '', pr.nome, GL[pr.grupo] || '', pr.ag || '', waNum(pr), [...new Set([...t.xs.filter(y => y.p.uid !== x.p.uid).map(y => y.p.profile.nome), ...par.map(o => o.profile.nome)])].join('; ')]);
    }
    for (const p of pv.pes) if (!pv.acts.some(x => x.p.uid === p.uid)) linhas.push([pv.k, '(sem actividades planificadas)', '', '', '', '', '', p.profile.nome, GL[p.profile.grupo] || '', p.profile.ag || '', waNum(p.profile), pv.pes.filter(o => o.uid !== p.uid).map(o => o.profile.nome).join('; ')]);
  }
  const url = URL.createObjectURL(xlsxSimples(linhas, 'Colaboração', [18, 30, 10, 28, 46, 11, 26, 30, 14, 14, 14, 50], 10)), el = document.createElement('a');
  el.href = url; el.download = `16dias_colaboracao_${today()}.xlsx`; document.body.appendChild(el); el.click(); el.remove(); setTimeout(() => URL.revokeObjectURL(url), 30000);
}
// Excel (.xlsx) simples feito no navegador: uma folha, cabeçalho laranja fixo, filtros e larguras.
// colWa: índice da coluna com números de WhatsApp, que passam a ligação clicável.
function xlsxSimples(linhas, nomeFolha, larguras, colWa = -1) {
  const x = v => String(v ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '');
  const col = i => { let s = ''; i++; while (i) { const m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = Math.floor((i - 1) / 26); } return s; };
  const ultima = col(linhas[0].length - 1), folha = x(nomeFolha).slice(0, 31);
  const rows = linhas.map((l, r) => `<row r="${r + 1}">${l.map((v, c) => {
    const ref = `${col(c)}${r + 1}`, st = r === 0 ? ' s="1"' : '';
    if (r > 0 && c === colWa && String(v).length >= 9) return `<c r="${ref}" t="str" s="2"><f>HYPERLINK("https://wa.me/${x(v)}","${x(v)}")</f><v>${x(v)}</v></c>`;
    if (typeof v === 'number') return `<c r="${ref}"${st}><v>${v}</v></c>`;
    return `<c r="${ref}" t="inlineStr"${st}><is><t xml:space="preserve">${x(v)}</t></is></c>`;
  }).join('')}</row>`).join('');
  const sheet = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>${larguras.map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`).join('')}</cols><sheetData>${rows}</sheetData><autoFilter ref="A1:${ultima}${linhas.length}"/></worksheet>`;
  const enc = new TextEncoder(), f = (nome, t) => ({ nome, dados: enc.encode(t) });
  return new Blob([fazerZip([
    f('[Content_Types].xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>'),
    f('_rels/.rels', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>'),
    f('xl/workbook.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="${folha}" sheetId="1" r:id="rId1"/></sheets><definedNames><definedName name="_xlnm._FilterDatabase" localSheetId="0" hidden="1">'${folha}'!$A$1:$${ultima}$${linhas.length}</definedName></definedNames></workbook>`),
    f('xl/_rels/workbook.xml.rels', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>'),
    f('xl/styles.xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="3"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font><font><u/><sz val="11"/><color rgb="FF0563C1"/><name val="Calibri"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFF26722"/><bgColor indexed="64"/></patternFill></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="3"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1"/><xf numFmtId="0" fontId="2" fillId="0" borderId="0" xfId="0" applyFont="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>'),
    f('xl/worksheets/sheet1.xml', sheet),
  ])], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
}

/* ---------- Validação ---------- */
// Fecha o detalhe da actividade e volta à lista, com a linha à vista.
function fecharDet(id) { open = null; renderAdmin(); const tr = $(`#a-tab tr.x[data-k="${CSS.escape(id)}"]`); if (tr) { tr.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); tr.classList.add('flash'); setTimeout(() => tr.classList.remove('flash'), 1600); } }
function acharAct(id) { for (const p of all) for (const a of p.acts || []) if (a.id === id) return a; return null; }
// Botões rápidos na linha da actividade: estado actual + ✓ ? ✕
function vQuick(x) {
  const e = valEst(x), [ic, cl] = VMETA[e];
  return `<div class="vq"><span class="vstate ${cl}" title="${esc(e)}${x.v.nota ? ' — ' + esc(x.v.nota) : ''}">${ic} ${esc(VCURTO[e])}${x.v.nota ? ' \u{1F4AC}' : ''}</span>`
    + `<span class="vbtns"><button type="button" class="vs-ok" data-vq="Validada" title="Validar" aria-label="Validar"${e === 'Validada' ? ' aria-pressed="true"' : ''}>✓</button>`
    + `<button type="button" class="vs-q" data-vq="Pedido de esclarecimento" title="Pedir esclarecimento" aria-label="Pedir esclarecimento"${e === 'Pedido de esclarecimento' ? ' aria-pressed="true"' : ''}>?</button>`
    + `<button type="button" class="vs-no" data-vq="Não aceite" title="Não aceitar" aria-label="Não aceitar"${e === 'Não aceite' ? ' aria-pressed="true"' : ''}>✕</button></span></div>`;
}
// Grava a validação (uma ou várias), actualiza logo o ecrã e permite anular.
async function validar(ids, estado, nota) {
  const antes = ids.map(id => { const a = acharAct(id); return [id, a ? { ...(a.val || {}) } : {}]; });
  for (const id of ids) { const a = acharAct(id); if (a) a.val = { estado, nota: nota !== undefined ? nota : a.val?.nota }; }
  renderAdmin();
  try {
    await api('/api/admin/validate', { method: 'POST', body: nota !== undefined ? { ids, estado, nota } : { ids, estado } });
    const n = ids.length;
    toast(n === 1 ? `${estado}${nota ? ' · comentário gravado' : ''}.` : `${n} actividades: ${estado}.`, false, async () => {
      // Anular: repõe o estado e o comentário anteriores de cada actividade.
      const grupos = {};
      for (const [id, v] of antes) { const k = JSON.stringify([v.estado || 'Por validar', v.nota || '']); (grupos[k] ||= []).push(id); }
      try {
        for (const [k, l] of Object.entries(grupos)) { const [e, no] = JSON.parse(k); await api('/api/admin/validate', { method: 'POST', body: { ids: l, estado: e, nota: no } }); for (const id of l) { const a = acharAct(id); if (a) a.val = { estado: e, nota: no }; } }
        renderAdmin(); toast('Validação anulada.');
      } catch (err) { toast(err.message, true); }
    });
  } catch (err) {
    for (const [id, v] of antes) { const a = acharAct(id); if (a) a.val = v; }
    renderAdmin(); toast(err.message, true);
  }
}
// Barra para validar várias actividades de uma vez.
function bulkBar(F) {
  const bar = $('#a-bulk');
  if (!F.length) { bar.classList.add('hide'); return; }
  const n = marcadas.size, porVal = F.filter(x => x.a.estado === 'Realizada' && complete(x.g, x.a) && valEst(x) === 'Por validar').length;
  bar.classList.remove('hide');
  bar.innerHTML = n
    ? `<b>${n} ${n === 1 ? 'actividade seleccionada' : 'actividades seleccionadas'}</b>
       <button class="btn sm vs-ok-b" data-bulk="Validada">✓ Validar</button>
       <input id="bulk-nota" placeholder="Comentário (opcional) para esclarecimento / não aceite">
       <button class="btn sm" data-bulk="Pedido de esclarecimento">? Pedir esclarecimento</button>
       <button class="btn sm" data-bulk="Não aceite">✕ Não aceitar</button>
       <button class="btn sm" data-bulk="Por validar">○ Voltar a "por validar"</button>
       <button class="linkbtn" data-bulk="limpar">Limpar selecção</button>`
    : `<span>Validar várias de uma vez: marque as caixas à esquerda ou</span>
       <button class="btn sm" data-bulk="completas"${porVal ? '' : ' disabled'}>Seleccionar as completas por validar (${porVal})</button>
       <button class="linkbtn" data-bulk="todas">Seleccionar todas as actividades da lista (${F.length})</button>`;
}

function renderAdmin() {
  koboInit();
  const R = rows(), ppl = all;
  const done = R.filter(x => x.a.estado === 'Realizada'), comp = done.filter(x => complete(x.g, x.a));
  const sum = f => done.reduce((s, x) => s + f(x), 0);
  $('#a-stats').innerHTML = [[ppl.length, 'Participantes registados'], [R.length, 'Actividades planificadas'], [done.length, 'Realizadas'], [done.length ? Math.round(comp.length / done.length * 100) + '%' : '–', 'Realizadas e relatadas'],
    [fmt(sum(x => x.g === 'A' ? reach('A', x.a) : 0)), 'Pessoas alcançadas presencialmente'], [fmt(sum(x => x.g === 'B' ? reach('B', x.a) : 0)), 'Audiência rádio / TV'], [fmt(sum(x => x.g === 'C' ? reach('C', x.a) : 0)), 'Visualizações digitais'], [fmt(sum(x => num(x.a.r?.enc))), 'Casos encaminhados']]
    .map(([n, l]) => `<div class="stat"><b>${esc(n)}</b><span>${esc(l)}</span></div>`).join('');
  const bp = {}, bt = {}; for (const x of R) { bp[x.a.prov || '—'] = (bp[x.a.prov || '—'] || 0) + 1; bt[x.a.tipo || '—'] = (bt[x.a.tipo || '—'] || 0) + 1; }
  bars($('#a-prov'), bp); bars($('#a-type'), bt);
  const ba = {}; for (const p of ppl) { const k = p.profile.ag || 'Sem agência indicada'; ba[k] = (ba[k] || 0) + 1; } bars($('#a-ag'), ba);
  const f = filtros(), vol = amode === 'vol', fot = amode === 'fot', cal = amode === 'cal', col = amode === 'col';
  if (vol && avol && !f.sel) avol = null;
  for (const m of ['vol', 'all', 'cal', 'fot', 'col']) $('#a-mode-' + m).setAttribute('aria-selected', amode === m);
  $('#fl-o-box').classList.toggle('hide', !vol || !!f.sel);
  $('#a-vol-box').classList.toggle('hide', !vol || !!f.sel);
  $('#a-tab-box').classList.toggle('hide', fot || cal || col || (vol && !f.sel));
  $('#a-gal').classList.toggle('hide', !fot);
  $('#a-cal').classList.toggle('hide', !cal);
  $('#a-col').classList.toggle('hide', !col);
  $('#a-ppl-box').classList.toggle('hide', amode !== 'all');
  $('#a-vhead').innerHTML = f.sel ? volHead(f.sel) : '';
  $('#a-tab').classList.toggle('vsel', !!f.sel);
  $('#a-tab').classList.toggle('grpd', !f.sel);
  $('#fl-q').placeholder = vol && !f.sel ? 'Nome, organização, contacto…' : 'Nome, local, tipo…';
  if (fot) renderGal(f);
  else if (cal) renderCal(f);
  else if (col) renderCol(f);
  else if (vol && !f.sel) renderVols(ppl, f);
  else {
  const F = R.filter(x => actMatch(x, f));
  const porData = (x, y) => ((x.a.data || '9') + (x.a.ini || '')).localeCompare((y.a.data || '9') + (y.a.ini || ''));
  // Sem voluntário aberto, a lista é agrupada por participante (ordem alfabética), cada grupo por data.
  F.sort(f.sel ? porData : (x, y) => (x.p.profile.nome || '').localeCompare(y.p.profile.nome || '', 'pt') || x.p.uid.localeCompare(y.p.uid) || porData(x, y));
  const grupos = {}; if (!f.sel) for (const x of F) (grupos[x.p.uid] ||= []).push(x);
  let ultimo = null;
  const vis = F.filter(x => f.sel || !fechados.has(x.p.uid)).map(x => x.a.id);
  const todasMarc = vis.length && vis.every(id => marcadas.has(id));
  let h = `<thead><tr><th class="ck"><input type="checkbox" data-all aria-label="Seleccionar todas as actividades visíveis"${todasMarc ? ' checked' : ''}></th><th>Data e hora</th><th>Participante</th><th>Actividade</th><th>Local</th><th>Situação</th><th class="num">Alcance</th><th>Evidências</th><th>Validação</th></tr></thead><tbody>`;
  if (!F.length) h += `<tr><td colspan="9" style="color:var(--mute);padding:24px 8px">${f.sel && !(f.sel.acts || []).length ? 'Este voluntário ainda não planificou nenhuma actividade.' : `Nenhuma actividade ${R.length ? 'corresponde aos filtros' : 'registada ainda'}.`}</td></tr>`;
  for (const x of F) {
    if (!f.sel && x.p.uid !== ultimo) {
      ultimo = x.p.uid;
      const lst = grupos[ultimo], st = volStats(x.p), fe = fechados.has(ultimo);
      h += `<tr class="grp${fe ? ' fech' : ''}" data-g="${esc(ultimo)}" tabindex="0" aria-expanded="${!fe}"><td colspan="9"><div class="gt"><span class="car">▾</span><b>${esc(x.p.profile.nome)}</b>`
        + `<span class="m">${esc([G[x.g]?.n, x.p.profile.org, x.p.profile.prov].filter(Boolean).join(' · '))}</span>`
        + `<span class="m">${lst.length} ${lst.length === 1 ? 'actividade' : 'actividades'}${lst.length !== st.n ? ` (de ${st.n})` : ''} · ${st.done} ${st.done === 1 ? 'realizada' : 'realizadas'} · <span class="pend${st.todo ? '' : ' zero'}">${st.todo} ${st.todo === 1 ? 'pendente' : 'pendentes'}</span></span>`
        + `<span class="sp"></span><button class="linkbtn" data-ficha="${esc(ultimo)}">Ver ficha</button></div></td></tr>`;
    }
    if (!f.sel && fechados.has(x.p.uid)) continue;
    const [s, c] = situ(x.g, x.a), key = x.a.id;
    h += `<tr class="x${marcadas.has(key) ? ' marc' : ''}" data-k="${esc(key)}"><td class="ck"><input type="checkbox" data-mk="${esc(key)}" aria-label="Seleccionar ${esc(x.a.titulo)}"${marcadas.has(key) ? ' checked' : ''}></td><td>${esc(x.a.data)} ${esc(x.a.ini)}–${esc(x.a.fim)}</td><td>${esc(x.p.profile.nome)}<br><small style="color:var(--mute)">${esc([x.p.profile.ag, G[x.g]?.n].filter(Boolean).join(' · '))}</small></td><td>${esc(x.a.titulo)}<br><small style="color:var(--mute)">${esc(x.a.tipo)}</small>${x.a.emgrupo && x.a.membros?.length ? '<br>' + chipGrupo(x.a) : ''}${f.sel && x.p.uid !== f.sel.uid ? `<br><small style="color:var(--mute)">Membro do grupo de ${esc(x.p.profile.nome)}</small>` : ''}</td><td>${esc(x.a.local)}<br><small style="color:var(--mute)">${esc([x.a.dist, x.a.prov].filter(Boolean).join(', '))}</small></td><td><span class="chip ${c}">${esc(s)}</span></td><td class="num">${x.a.estado === 'Realizada' ? fmt(reach(x.g, x.a)) : '–'}</td><td>${(x.a.ev || []).length ? evStrip(x.a.ev, 3, 'tiny') : '<span style="color:var(--mute)">0</span>'}</td><td>${vQuick(x)}${koboBadge(x.a)}</td></tr>`;
    if (open === key) h += `<tr class="det"><td colspan="9">${detail(x)}</td></tr>`;
  }
  $('#a-tab').innerHTML = h + '</tbody>';
  for (const id of [...marcadas]) if (!R.some(x => x.a.id === id)) marcadas.delete(id);
  }
  bulkBar(vol && !f.sel || fot || cal || col ? [] : R.filter(x => actMatch(x, f)));
  let hp = `<thead><tr><th>Nome</th><th>Agência</th><th>Grupo</th><th>Organização / perfil</th><th>Província</th><th>Contacto</th><th class="num">Planif.</th><th class="num">Realiz.</th><th class="num">Complet.</th><th></th></tr></thead><tbody>`;
  for (const p of ppl) {
    const ac = p.acts || [], g = p.profile.grupo, d = ac.filter(a => a.estado === 'Realizada');
    hp += `<tr><td>${esc(p.profile.nome)}</td><td>${agChip(p.profile)}</td><td>${esc(G[g]?.n || '')}</td><td>${esc(p.profile.org)}</td><td>${esc([p.profile.dist, p.profile.prov].filter(Boolean).join(', '))}</td><td>${contactos(p.profile)}</td><td class="num">${ac.length}</td><td class="num">${d.length}</td><td class="num">${d.filter(a => complete(g, a)).length}</td><td><button class="btn sm" data-pin="${esc(p.uid)}" data-nome="${esc(p.profile.nome)}">Repor PIN</button></td></tr>`;
  }
  if (!ppl.length) hp += `<tr><td colspan="10" style="color:var(--mute);padding:24px 8px">Ainda ninguém se registou.</td></tr>`;
  $('#a-ppl').innerHTML = hp + '</tbody>';
}
function detail(x) {
  const a = x.a, r = a.r || {}, g = x.g;
  const rr = g === 'A' ? `Mulheres ${fmt(r.m)} · Homens ${fmt(r.h)} · Raparigas ${fmt(r.rp)} · Rapazes ${fmt(r.ro)} · Casos encaminhados ${fmt(r.enc)} · Materiais ${fmt(r.mat)}`
    : g === 'B' ? `Órgão: ${esc(r.meio)} · Emissão: ${esc(r.emi)} · Audiência ${fmt(r.aud)} · Convidados ${fmt(r.conv)}${num(r.views) + num(r.alc) + num(r.int) + num(r.part) ? ` · Visualizações ${fmt(r.views)} · Alcance ${fmt(r.alc)} · Interacções ${fmt(r.int)} · Partilhas ${fmt(r.part)}` : ''}`
      : `Visualizações ${fmt(r.views)} · Alcance ${fmt(r.alc)} · Interacções ${fmt(r.int)} · Partilhas ${fmt(r.part)}`;
  const ln = links(a).map(u => /^https:\/\//.test(u) ? `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(u)}</a>` : esc(u)).join('<br>');
  const ev = (a.ev || []).map(e => { const src = safeHref(e.url), img = /^image\//.test(e.type || ''); return `<div class="ev">${evLink(e)}<div class="cap"><span>${esc(EVK[e.k] || e.k)}</span></div></div>`; }).join('');
  return `<div style="display:grid;gap:8px">
   <div><b>Contactos:</b> ${contactos(x.p.profile).replace(/<br>/g, ' · ')} · <b>Público-alvo:</b> ${esc(a.publico)} · <b>Esperado:</b> ${fmt(a.esperado)}${a.parc ? ' · <b>Parceiros:</b> ' + esc(a.parc) : ''}${a.prod ? ' · <b>Produtos previstos:</b> ' + esc(a.prod) : ''}</div>
   ${a.emgrupo && a.membros?.length ? `<div><b>Actividade em grupo:</b> organizada por ${esc(x.p.profile.nome)} · membros: ${esc(membrosTxt(a))}</div>` : ''}
   ${a.guiao ? `<div><b>Guião / mensagens para validação:</b> ${esc(a.guiao)}</div>` : ''}
   <div><b>Resultados:</b> ${rr}</div>
   <div><b>O que foi feito:</b> ${esc(r.desc) || '<i>sem relato</i>'}</div>
   ${r.qst ? `<div><b>Questões do público:</b> ${esc(r.qst)}</div>` : ''}${r.lic ? `<div><b>Lições:</b> ${esc(r.lic)}</div>` : ''}${r.colab ? `<div><b>Colaboração:</b> ${esc(r.colab)}</div>` : ''}
   ${a.estado === 'Realizada' ? `${g === 'A' ? '' : `<div><b>Salvaguarda:</b> <span class="chip ${r.valp ? 'c-ok' : 'c-plan'}">${r.valp ? 'Conteúdo validado antes da divulgação' : 'Validação prévia não indicada'}</span></div>`}` : ''}
   ${ln ? `<div><b>Links:</b><br>${ln}</div>` : ''}
   <div><b>Requisitos:</b> ${reqs(g, a).map(([l, o]) => `<span class="chip ${o ? 'c-ok' : 'c-warn'}">${esc(l)}</span>`).join(' ')}</div>
   ${ev ? `<div class="evs">${ev}</div>` : '<div style="color:var(--mute)">Sem ficheiros carregados.</div>'}
   <div class="vbox" data-vbox="${esc(a.id)}">
    <div class="vbox-h"><b>Validação</b><span class="vstate ${VMETA[valEst(x)][1]}">${VMETA[valEst(x)][0]} ${esc(valEst(x))}</span></div>
    <div class="vseg" role="radiogroup" aria-label="Estado da validação">${VAL.map(v => `<button type="button" role="radio" aria-checked="${valEst(x) === v}" class="${VMETA[v][1]}" data-vset="${esc(v)}">${VMETA[v][0]} ${esc(v)}</button>`).join('')}</div>
    <label for="vn-${esc(a.id)}">Comentário para o participante <small>(aparece na página dele)</small></label>
    <textarea id="vn-${esc(a.id)}" data-vn rows="2" placeholder="Ex.: Falta a lista de presença.">${esc(x.v.nota)}</textarea>
    <div class="frases">${FRASES.map(t => `<button type="button" class="chipx" data-frase="${esc(t)}">${esc(t)}</button>`).join('')}</div>
    <div class="row"><button class="btn sm pri" data-vsave="${esc(a.id)}">Gravar comentário</button><small style="color:var(--mute)">Gravar fecha esta parte · Ctrl+Enter também grava</small></div>
   </div></div>`;
}

/* ---------- KoboToolbox ---------- */
let koboOk = false;
async function koboInit() {
  if (!MOSTRAR_KOBO) return;
  if (koboOk) return; koboOk = true;
  const msg = $('#k-msg');
  try {
    const d = await api('/api/admin/kobo');
    if (!d.configurado) { $('#k-f').innerHTML = '<option value="">—</option>'; msg.textContent = 'O Kobo ainda não está ligado. Na Vercel, adicione a variável KOBO_TOKEN (e KOBO_SERVER, se usar o servidor europeu) e volte a publicar.'; return; }
    if (!d.forms.length) { $('#k-f').innerHTML = '<option value="">—</option>'; msg.textContent = 'Ligado a ' + d.servidor + ', mas a conta não tem formulários.'; return; }
    $('#k-f').innerHTML = d.forms.map(f => `<option value="${esc(f.uid)}"${f.uid === d.padrao ? ' selected' : ''}>${esc(f.nome)} (${fmt(f.n)} submissões${f.publicado ? '' : ', não publicado'})</option>`).join('');
    msg.textContent = 'Ligado a ' + d.servidor + '. Escolha o formulário e carregue em «Ver dados».'; koboSyncUI();
    if (d.padrao && d.forms.some(f => f.uid === d.padrao)) koboLoad();
  } catch (e) { koboOk = false; msg.textContent = e.message; }
}
async function koboLoad() {
  const f = $('#k-f').value, msg = $('#k-msg'); if (!f) return;
  msg.textContent = 'A carregar dados do Kobo…'; $('#k-tab').innerHTML = '';
  try {
    const d = await api('/api/admin/kobo?f=' + encodeURIComponent(f));
    const csv = $('#k-csv'); csv.href = '/api/admin/kobo?csv=1&f=' + encodeURIComponent(f); csv.classList.remove('hide');
    msg.textContent = `${fmt(d.total)} submissões.` + (d.total > d.rows.length ? ` A tabela mostra as ${d.rows.length} mais recentes; o CSV tem todas.` : '');
    const cols = d.cols.slice(0, 14), anx = d.anexos || [], temAnx = anx.some(x => x && x.length);
    let h = `<thead><tr>${cols.map(c => `<th>${esc(c)}</th>`).join('')}${temAnx ? '<th>Fotos / anexos</th>' : ''}</tr></thead><tbody>`;
    for (const [ri, r] of d.rows.entries()) h += `<tr>${cols.map(c => `<td>${esc(c === 'Submetido em' && r[c] ? String(r[c]).replace('T', ' ').slice(0, 16) : r[c])}</td>`).join('')}${temAnx ? koboAnx(anx[ri]) : ''}</tr>`;
    if (!d.rows.length) h += `<tr><td colspan="${cols.length || 1}" style="color:var(--mute);padding:24px 8px">Ainda não há submissões.</td></tr>`;
    $('#k-tab').innerHTML = h + '</tbody>';
  } catch (e) { msg.textContent = e.message; }
}

/* ---------- logótipo e PDF ---------- */
// O ficheiro do logótipo tem margens brancas grandes: recorta-as no navegador.
let logoP = null;
function logoData() {
  if (!logoP) logoP = new Promise(res => {
    const im = new Image();
    im.onload = () => {
      try {
        const c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight;
        const x = c.getContext('2d'); x.drawImage(im, 0, 0);
        const d = x.getImageData(0, 0, c.width, c.height).data;
        let x0 = c.width, y0 = c.height, x1 = -1, y1 = -1;
        for (let y = 0; y < c.height; y++) for (let i = 0; i < c.width; i++) {
          const k = (y * c.width + i) * 4;
          if (d[k + 3] > 20 && (d[k] < 235 || d[k + 1] < 235 || d[k + 2] < 235)) { if (i < x0) x0 = i; if (i > x1) x1 = i; if (y < y0) y0 = y; if (y > y1) y1 = y; }
        }
        if (x1 < 0) return res(null);
        const w = x1 - x0 + 1, h = y1 - y0 + 1, o = document.createElement('canvas'); o.width = w; o.height = h;
        const ox = o.getContext('2d'); ox.fillStyle = '#fff'; ox.fillRect(0, 0, w, h); ox.drawImage(c, x0, y0, w, h, 0, 0, w, h);
        res({ url: o.toDataURL('image/png'), w, h });
      } catch { res(null); }
    };
    im.onerror = () => res(null);
    im.src = '/logo-onu-mulheres.png';
  });
  return logoP;
}

const PDF_AZUL = [10, 116, 185], PDF_LARANJA = [247, 161, 94], PDF_LARANJA_T = [243, 149, 73], PDF_TINTA = [27, 42, 56], PDF_CINZA = [91, 107, 121];
const nomeFicheiro = s => s.normalize('NFD').replace(/\p{M}/gu, '').replace(/[^\w]+/g, '_').replace(/^_|_$/g, '').toLowerCase();
const hoje = () => new Date().toLocaleDateString(lang() === 'en' ? 'en-GB' : 'pt-PT', { day: '2-digit', month: 'long', year: 'numeric' });
const txt = v => String(v ?? '').replace(/\s+/g, ' ').trim();

function resultados(g, a) {
  const r = a.r || {};
  if (g === 'A') return `Mulheres ${fmt(r.m)} · Homens ${fmt(r.h)} · Raparigas ${fmt(r.rp)} · Rapazes ${fmt(r.ro)}\nTotal ${fmt(reach('A', a))} · Pedidos encaminhados ${fmt(r.enc)} · Materiais ${fmt(r.mat)}`;
  if (g === 'B') return `Órgão: ${txt(r.meio) || '—'} · Emissão: ${txt(r.emi) || '—'}\nAudiência ${fmt(r.aud)} · Convidados ${fmt(r.conv)}${num(r.views) ? ` · Visualizações ${fmt(r.views)}` : ''}`;
  return `Visualizações ${fmt(r.views)} · Alcance ${fmt(r.alc)}\nInteracções ${fmt(r.int)} · Partilhas ${fmt(r.part)}`;
}
function evidTexto(a) {
  const n = {}; for (const e of a.ev || []) n[e.k] = (n[e.k] || 0) + 1;
  const l = Object.entries(n).map(([k, c]) => `${c} ${(EVK[k] || k).toLowerCase()}`);
  return l.length ? l.join('\n') : 'Sem ficheiros';
}

// Em EN, os textos do PDF passam pela tradução (o conteúdo dos voluntários fica como está).
function pdfTr(doc) { const t = doc.text.bind(doc); doc.text = (s, ...r) => t(Array.isArray(s) ? s.map(tr) : tr(s), ...r); return doc; }
const trRows = rs => rs.map(r => r.map(c => (typeof c === 'string' ? tr(c) : c && typeof c.content === 'string' ? { ...c, content: tr(c.content) } : c)));
// itens: [{ p: perfil, a: actividade }]; tipo: 'plan' (actividades) ou 'rep' (relatório)
async function gerarPDF(tipo, itens, ambito) {
  toast('A preparar o PDF…');
  try {
    const [{ jsPDF }, { default: autoTable }, logo] = await Promise.all([import('jspdf'), import('jspdf-autotable'), logoData()]);
    const doc = pdfTr(new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' }));
    const W = doc.internal.pageSize.getWidth(), H = doc.internal.pageSize.getHeight(), M = 12;
    const titulo = tipo === 'plan' ? 'Planificação das actividades' : 'Relatório das actividades realizadas';
    const lista = [...itens].sort((x, y) => ((x.a.data || '9') + (x.a.ini || '')).localeCompare((y.a.data || '9') + (y.a.ini || '')));
    const usar0 = tipo === 'rep' ? lista.filter(x => x.a.estado === 'Realizada') : lista;
    // Com mais de um participante (ou no painel da equipa), o PDF vem organizado por participante:
    // uma linha de título por pessoa e as suas actividades por data.
    const porPart = new Set(usar0.map(x => x.p.id)).size > 1 || role === 'admin', varios = false;
    const usar = porPart ? [...usar0].sort((x, y) => txt(x.p.nome).localeCompare(txt(y.p.nome), 'pt') || String(x.p.id).localeCompare(String(y.p.id))) : usar0;
    const cab = () => {
      doc.setFillColor(...PDF_LARANJA); doc.rect(0, 0, W, 3, 'F');
      let x = M;
      if (logo) { const h = 13, w = h * logo.w / logo.h; doc.addImage(logo.url, 'PNG', M, 6, w, h); x = M + w + 6; }
      doc.setTextColor(...PDF_TINTA); doc.setFont('helvetica', 'bold'); doc.setFontSize(14); doc.text(titulo, W - M, 11, { align: 'right' });
      doc.setTextColor(...PDF_CINZA); doc.setFont('helvetica', 'normal'); doc.setFontSize(9);
      doc.text('16 Dias de Activismo contra a VBG · 25 Nov – 10 Dez 2026 · Moçambique', W - M, 16.5, { align: 'right' });
      doc.setDrawColor(219, 229, 237); doc.setLineWidth(0.3); doc.line(M, 22, W - M, 22);
    };
    cab();
    doc.setTextColor(...PDF_TINTA); doc.setFontSize(10); doc.setFont('helvetica', 'normal');
    doc.text(ambito, M, 28);
    // resumo
    const done = usar.filter(x => x.a.estado === 'Realizada');
    const soma = g => done.filter(x => x.p.grupo === g).reduce((s, x) => s + reach(g, x.a), 0);
    const resumo = tipo === 'plan'
      ? [['Actividades', fmt(usar.length)], ['Realizadas', fmt(done.length)], ['Planificadas', fmt(usar.filter(x => x.a.estado === 'Planificada').length)], ['Adiadas / canceladas', fmt(usar.filter(x => ['Adiada', 'Cancelada'].includes(x.a.estado)).length)]]
      : [['Actividades realizadas', fmt(done.length)], ['Pessoas alcançadas (presencial)', fmt(soma('A'))], ['Audiência rádio / TV', fmt(soma('B'))], ['Visualizações digitais', fmt(soma('C'))], ['Pedidos de ajuda encaminhados', fmt(done.reduce((s, x) => s + num(x.a.r?.enc), 0))], ['Relatadas', fmt(done.filter(x => complete(x.p.grupo, x.a)).length)]];
    const bw = (W - 2 * M - (resumo.length - 1) * 3) / resumo.length;
    resumo.forEach(([l, v], i) => {
      const x = M + i * (bw + 3);
      doc.setFillColor(244, 248, 251); doc.setDrawColor(219, 229, 237); doc.roundedRect(x, 32, bw, 15, 1.5, 1.5, 'FD');
      doc.setFillColor(...PDF_LARANJA); doc.rect(x, 32, bw, 0.9, 'F');
      doc.setTextColor(...PDF_TINTA); doc.setFont('helvetica', 'bold'); doc.setFontSize(13); doc.text(String(v), x + 3, 40);
      doc.setTextColor(...PDF_CINZA); doc.setFont('helvetica', 'normal'); doc.setFontSize(7.5); doc.text(l, x + 3, 44.5);
    });
    let head, body, colStyles;
    if (tipo === 'plan') {
      head = [['Data', 'Horário', ...(varios ? ['Participante'] : []), 'Actividade', 'Local', 'Público-alvo', 'Esperado', 'Situação']];
      body = usar.map(({ p, a }) => [a.data ? dlabel(a.data) : 'Sem data', `${a.ini || '--:--'}–${a.fim || '--:--'}`, ...(varios ? [`${txt(p.nome)}\n${G[p.grupo]?.n || ''}`] : []),
        `${txt(a.titulo) || txt(a.tipo)}\n${txt(a.tipo)}${a.emgrupo && a.membros?.length ? '\nEm grupo com: ' + membrosTxt(a) : ''}`, [txt(a.local), [a.dist, a.prov].filter(Boolean).join(', ')].filter(Boolean).join('\n'), txt(a.publico), a.esperado ? fmt(a.esperado) : '—', situ(p.grupo, a)[0]]);
      colStyles = varios ? { 0: { cellWidth: 30 }, 1: { cellWidth: 20 }, 2: { cellWidth: 42 }, 6: { cellWidth: 18, halign: 'right' }, 7: { cellWidth: 30 } } : { 0: { cellWidth: 34 }, 1: { cellWidth: 22 }, 5: { cellWidth: 20, halign: 'right' }, 6: { cellWidth: 34 } };
    } else {
      head = [['Data e local', ...(varios ? ['Participante'] : []), 'Actividade', 'Resultados', 'O que foi feito · questões · lições', 'Evidências', 'Validação']];
      body = usar.map(({ p, a }) => {
        const r = a.r || {}, v = a.val || {};
        const rel = [txt(r.desc) || 'Sem relato.', r.qst ? 'Questões do público: ' + txt(r.qst) : '', r.lic ? 'Lições: ' + txt(r.lic) : '', links(a).length ? 'Links: ' + links(a).join(' ') : ''].filter(Boolean).join('\n\n');
        return [`${a.data ? dlabel(a.data) : 'Sem data'}\n${a.ini || ''}–${a.fim || ''}\n${[txt(a.local), a.dist, a.prov].filter(Boolean).join(', ')}`, ...(varios ? [`${txt(p.nome)}\n${G[p.grupo]?.n || ''}`] : []),
          `${txt(a.titulo) || txt(a.tipo)}\n${txt(a.tipo)}${a.emgrupo && a.membros?.length ? '\nEm grupo com: ' + membrosTxt(a) : ''}`, resultados(p.grupo, a), rel, evidTexto(a), `${v.estado || 'Por validar'}${v.nota ? '\n' + txt(v.nota) : ''}`];
      });
      colStyles = varios ? { 0: { cellWidth: 34 }, 1: { cellWidth: 32 }, 2: { cellWidth: 34 }, 3: { cellWidth: 44 }, 5: { cellWidth: 28 }, 6: { cellWidth: 26 } } : { 0: { cellWidth: 38 }, 1: { cellWidth: 38 }, 2: { cellWidth: 50 }, 4: { cellWidth: 30 }, 5: { cellWidth: 28 } };
    }
    if (porPart && body.length) {
      const nc = head[0].length, comHead = [];
      let ult = null;
      usar.forEach((x, i) => {
        if (x.p.id !== ult) {
          ult = x.p.id;
          const dele = usar.filter(y => y.p.id === ult), feitas = dele.filter(y => y.a.estado === 'Realizada').length;
          const info = [x.p.ag, G[x.p.grupo]?.n, txt(x.p.org), x.p.prov].filter(Boolean).join(' · ');
          const conta = tipo === 'plan' ? `${dele.length} ${dele.length === 1 ? 'actividade' : 'actividades'} · ${feitas} ${feitas === 1 ? 'realizada' : 'realizadas'}` : `${dele.length} ${dele.length === 1 ? 'actividade realizada' : 'actividades realizadas'}`;
          comHead.push([{ content: `${txt(x.p.nome)} · ${info ? info + ' · ' : ''}${conta}`, colSpan: nc, styles: { fillColor: [253, 238, 226], fontStyle: 'bold', fontSize: 9, textColor: PDF_TINTA, cellPadding: { top: 2.4, bottom: 2.4, left: 2.2, right: 2.2 } } }]);
        }
        comHead.push(body[i]);
      });
      body = comHead;
    }
    if (!body.length) body = [[{ content: tipo === 'plan' ? 'Não há actividades para mostrar.' : 'Ainda não há actividades realizadas para relatar.', colSpan: head[0].length, styles: { halign: 'center', textColor: PDF_CINZA } }]];
    autoTable(doc, {
      head: trRows(head), body: trRows(body), startY: 52, margin: { top: 27, left: M, right: M, bottom: 14 }, columnStyles: colStyles,
      styles: { font: 'helvetica', fontSize: 8, cellPadding: 1.8, textColor: PDF_TINTA, lineColor: [219, 229, 237], lineWidth: 0.2, valign: 'top', overflow: 'linebreak' },
      headStyles: { fillColor: PDF_LARANJA_T, textColor: PDF_TINTA, fontStyle: 'bold', fontSize: 8.5 },
      alternateRowStyles: { fillColor: [247, 250, 252] },
      didDrawPage: d => { if (d.pageNumber > 1) cab(); },
      rowPageBreak: 'avoid',
    });
    const n = doc.getNumberOfPages();
    for (let i = 1; i <= n; i++) {
      doc.setPage(i); doc.setFontSize(7.5); doc.setTextColor(...PDF_CINZA); doc.setFont('helvetica', 'normal');
      doc.text(`ONU Mulheres Moçambique · Gerado em ${hoje()}`, M, H - 7);
      doc.text(`Página ${i} de ${n}`, W - M, H - 7, { align: 'right' });
    }
    if (lang() === 'en') doc.save(tipo === 'plan' ? `16days_activities_${nomeFicheiro(ambito).slice(0, 40)}_${today()}.pdf` : '16 days report.pdf');
    else doc.save(tipo === 'plan' ? `16dias_actividades_${nomeFicheiro(ambito).slice(0, 40)}_${today()}.pdf` : '16 dias relatorio.pdf');
    toast('PDF descarregado.');
  } catch (e) { console.error(e); toast('Não foi possível criar o PDF. Tente novamente.', true); }
}
function pdfMeu(tipo) {
  const p = mine.profile;
  gerarPDF(tipo, (mine.acts || []).map(a => ({ p, a })), `${p.nome} · ${[G[p.grupo]?.n, p.org, p.prov].filter(Boolean).join(' · ')}`);
}
function pdfPainel(tipo) {
  const f = filtros(), lista = amode === 'vol' && !f.sel;
  const F = rows().filter(x => lista ? (!f.g || x.g === f.g) && (!f.p || x.a.prov === f.p) && (!f.s || situ(x.g, x.a)[0] === f.s)
    && agOk(x.p.profile, f) && (!f.q || [x.p.profile.nome, x.p.profile.org, x.p.profile.cont, x.p.profile.email, x.p.profile.dist].join(' ').toLowerCase().includes(f.q)) : actMatch(x, f));
  const filtrosTxt = [f.a && (f.a === SEM_AG ? 'Sem agência indicada' : f.a), f.g && G[f.g]?.n, f.p, f.s, f.q && `pesquisa “${f.q}”`].filter(Boolean);
  const ambito = f.sel ? `${f.sel.profile.nome} · ${[G[f.sel.profile.grupo]?.n, f.sel.profile.org, f.sel.profile.prov].filter(Boolean).join(' · ')}` : 'Todas as actividades';
  gerarPDF(tipo, F.map(x => ({ p: x.p.profile, a: x.a })), ambito + (filtrosTxt.length ? ' · Filtros: ' + filtrosTxt.join(' · ') : ''));
}

/* ---------- arranque ---------- */
export function start() {
  if (start.done) return; start.done = true;
  initLang();
  // Evidências: abrir no visualizador em vez de um novo separador.
  document.addEventListener('click', e => {
    if (e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    const a = e.target.closest('a[data-lb]'), m = e.target.closest('[data-more]');
    if (!a && !m) return;
    const box = (a || m).closest('.evs'); if (!box) return;
    e.preventDefault(); e.stopPropagation();
    lbOpen(box, a ? [...box.querySelectorAll('a[data-lb]')].indexOf(a) : Number(m.dataset.more));
  }, true);
  // Miniatura que não carrega (ex.: formato não suportado): mostra o tipo de ficheiro.
  document.addEventListener('error', e => {
    const t = e.target;
    if (!(t instanceof HTMLElement) || !t.matches('a.th img, a.th video')) return;
    const s = document.createElement('span'); s.className = 'ico'; s.textContent = t.tagName === 'VIDEO' ? '▶ Vídeo' : 'Imagem';
    t.parentElement.querySelector('.play')?.remove(); t.replaceWith(s);
  }, true);
  // Em ecrãs pequenos, cada célula das tabelas mostra o nome da coluna.
  new MutationObserver(() => { for (const c of document.querySelectorAll('.stack td:not([data-l])')) { let i = 0, p = c; while ((p = p.previousElementSibling)) i += p.colSpan; c.dataset.l = c.closest('table').rows[0].cells[i]?.textContent || ''; } }).observe(document.body, { childList: true, subtree: true });
  const grp = opts(Object.keys(G).map(k => [k, G[k].n]), '', 'Escolha o seu grupo');
  $('#n-grupo').innerHTML = grp; $('#n-prov').innerHTML = opts(PROV, '', 'Escolha a província');
  $('#fl-a').innerHTML = opts([...AGENCIAS, [SEM_AG, 'Sem agência indicada']], '', 'Todas');
  $('#n-ag').innerHTML = opts(AGENCIAS, '', 'Escolha a agência');
  $('#fl-g').innerHTML = opts(Object.keys(G).map(k => [k, G[k].n]), '', 'Todos');
  $('#fl-p').innerHTML = opts(PROV, '', 'Todas');
  $('#fl-s').innerHTML = opts(SIT, '', 'Todas');
  $('#fl-v').innerHTML = opts(VAL, '', 'Todas');

  $('#f-login').addEventListener('submit', async e => {
    e.preventDefault();
    try { await api('/api/auth/login', { method: 'POST', body: { cont: $('#l-cont').value, pin: $('#l-pin').value } }); $('#l-pin').value = ''; await load(); }
    catch (err) { toast(err.message, true); }
  });
  $('#f-new').addEventListener('submit', async e => {
    e.preventDefault();
    if ($('#n-pin').value !== $('#n-pin2').value) return toast('Os PINs não coincidem.', true);
    const b = { nome: $('#n-nome').value, grupo: $('#n-grupo').value, ag: $('#n-ag').value, org: $('#n-org').value, cont: $('#n-cont').value, email: $('#n-email').value, wa: $('#n-wa-same').checked ? $('#n-cont').value : $('#n-wa').value, prov: $('#n-prov').value, dist: $('#n-dist').value, pin: $('#n-pin').value, tor: $('#n-tor').checked };
    try { await api('/api/auth/register', { method: 'POST', body: b }); toast('Registo criado. Guarde o seu PIN.'); await load(); }
    catch (err) { toast(err.message, true); }
  });
  const waSync = () => { const same = $('#n-wa-same').checked; $('#n-wa').disabled = same; $('#n-wa').required = !same; if (same) $('#n-wa').value = $('#n-cont').value; };
  $('#n-wa-same').addEventListener('change', waSync); $('#n-cont').addEventListener('input', waSync); waSync();
  const admForm = on => { $('#f-adm').classList.toggle('hide', !on); $('#b-adm').setAttribute('aria-expanded', on); if (on) { $('#f-adm').scrollIntoView({ behavior: 'smooth', block: 'start' }); $('#a-pw').focus({ preventScroll: true }); } };
  $('#b-adm').onclick = () => { if (role) return; admForm($('#f-adm').classList.contains('hide')); };
  $('#a-x').onclick = () => admForm(false);
  $('#f-adm').addEventListener('submit', async e => {
    e.preventDefault();
    try { await api('/api/auth/admin', { method: 'POST', body: { password: $('#a-pw').value } }); $('#a-pw').value = ''; await load(); }
    catch (err) { toast(err.message, true); }
  });
  $('#b-out').onclick = async () => { await api('/api/auth/logout', { method: 'POST' }).catch(() => {}); role = null; mine = null; all = []; koboOk = false; render(); };

  $('#f-reg').addEventListener('submit', async e => {
    e.preventDefault();
    const p = { nome: $('#r-nome').value.trim(), grupo: $('#r-grupo').value, ag: $('#r-ag').value, org: $('#r-org').value.trim(), prov: $('#r-prov').value, dist: $('#r-dist').value.trim(), email: $('#r-email').value.trim(), wa: $('#r-wa').value.trim() };
    try { const r = await api('/api/me', { method: 'PUT', body: p }); Object.assign(mine.profile, p, { email: r.email, wa: r.wa }); cur = 'mine'; render(); toast('Registo actualizado.'); }
    catch (err) { toast(err.message, true); }
  });
  $('#r-cancel').onclick = () => { cur = 'mine'; render(); };
  $('#b-prof').onclick = regForm;
  $('#b-new').onclick = () => planDlg(null);
  $('#me-list').addEventListener('click', e => { const r = e.target.closest('[data-rep]'), d = e.target.closest('[data-ed]'); if (r) repDlg(r.dataset.rep); if (d) planDlg(d.dataset.ed); });
  $('#tab-mine').onclick = () => { cur = 'mine'; render(); };

  ov().addEventListener('click', e => { if (e.target === ov()) closeDlg(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && ov().classList.contains('on')) closeDlg(); });
  // Enter passa ao campo seguinte; no último campo envia o formulário. Nas caixas de texto longas, Enter muda de linha.
  const campos = f => [...f.querySelectorAll('input, select, textarea')].filter(x => !x.disabled && !['hidden', 'file', 'submit', 'button'].includes(x.type) && x.offsetParent !== null);
  document.addEventListener('keydown', e => {
    if (e.key !== 'Enter' || e.shiftKey || e.ctrlKey || e.altKey || e.metaKey || e.isComposing) return;
    const el = e.target, f = el.closest && el.closest('form');
    if (!f || !(el.matches('input, select')) || ['file', 'submit', 'button'].includes(el.type)) return;
    const l = campos(f), i = l.indexOf(el);
    if (i < 0) return;
    e.preventDefault();
    if (i < l.length - 1) { l[i + 1].focus(); if (l[i + 1].select && l[i + 1].matches('input:not([type=checkbox]):not([type=radio])')) l[i + 1].select(); }
    else f.requestSubmit();
  });
  // No telemóvel, a tecla Enter mostra "Seguinte" ou "Concluído".
  document.addEventListener('focusin', e => {
    const el = e.target, f = el.closest && el.closest('form');
    if (!f || !el.matches('input, select')) return;
    const l = campos(f); el.setAttribute('enterkeyhint', l.indexOf(el) === l.length - 1 ? 'done' : 'next');
  });

  $('#a-tab').addEventListener('click', async e => {
    // Selecção para validar em grupo
    const ck = e.target.closest('[data-mk]');
    if (ck) { ck.checked ? marcadas.add(ck.dataset.mk) : marcadas.delete(ck.dataset.mk); renderAdmin(); return; }
    if (e.target.closest('td.ck')) return;
    const ta = e.target.closest('[data-all]');
    if (ta) { const ids = [...$('#a-tab').querySelectorAll('[data-mk]')].map(i => i.dataset.mk); ta.checked ? ids.forEach(i => marcadas.add(i)) : ids.forEach(i => marcadas.delete(i)); renderAdmin(); return; }
    // Validação rápida na linha (✓ ? ✕)
    const vq = e.target.closest('[data-vq]');
    if (vq) {
      const id = vq.closest('tr').dataset.k, est = vq.dataset.vq;
      await validar([id], est);
      if (est !== 'Validada') { open = id; renderAdmin(); setTimeout(() => $(`#vn-${CSS.escape(id)}`)?.focus(), 30); }
      return;
    }
    // Painel de validação dentro da actividade
    const vs = e.target.closest('[data-vset]');
    if (vs) { const box = vs.closest('[data-vbox]'), id = box.dataset.vbox; await validar([id], vs.dataset.vset, box.querySelector('[data-vn]').value.trim()); if (vs.dataset.vset === 'Validada') fecharDet(id); else setTimeout(() => $(`#vn-${CSS.escape(id)}`)?.focus(), 30); return; }
    const fr = e.target.closest('[data-frase]');
    if (fr) { const t = fr.closest('[data-vbox]').querySelector('[data-vn]'); t.value = (t.value.trim() ? t.value.trim() + ' ' : '') + fr.dataset.frase; t.focus(); return; }
    const sv = e.target.closest('[data-vsave]');
    if (sv) { const box = sv.closest('[data-vbox]'), id = box.dataset.vbox, a = acharAct(id); await validar([id], a?.val?.estado || 'Por validar', box.querySelector('[data-vn]').value.trim()); fecharDet(id); return; }
    if (e.target.closest('.det')) return;
    const fi = e.target.closest('[data-ficha]');
    if (fi) { amode = 'vol'; abrirVol(fi.dataset.ficha); return; }
    const gr = e.target.closest('tr.grp');
    if (gr) { const u = gr.dataset.g; fechados.has(u) ? fechados.delete(u) : fechados.add(u); renderAdmin(); return; }
    const tr = e.target.closest('tr.x'); if (!tr) return; open = open === tr.dataset.k ? null : tr.dataset.k; renderAdmin();
  });
  $('#a-tab').addEventListener('keydown', e => {
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey) && e.target.matches('[data-vn]')) { e.preventDefault(); e.target.closest('[data-vbox]').querySelector('[data-vsave]').click(); return; }
    const gr = e.target.closest('tr.grp'); if (!gr || (e.key !== 'Enter' && e.key !== ' ') || e.target.closest('button')) return;
    e.preventDefault(); const u = gr.dataset.g; fechados.has(u) ? fechados.delete(u) : fechados.add(u); renderAdmin();
    $(`#a-tab tr.grp[data-g="${CSS.escape(u)}"]`)?.focus();
  });
  const pinClick = async e => {
    const b = e.target.closest('[data-pin]'); if (!b) return;
    if (!b.dataset.c) { b.dataset.c = 1; b.textContent = 'Confirmar'; return; }
    try {
      const { pin } = await api('/api/admin/reset-pin', { method: 'POST', body: { id: b.dataset.pin } });
      openDlg(`<h2>Novo PIN</h2><p>Comunique este PIN a ${esc(b.dataset.nome)} por telefone ou mensagem. Não será mostrado de novo.</p><div class="pinbox">${esc(pin)}</div><div class="foot"><button class="btn pri" id="pin-x">Fechar</button></div>`);
      $('#pin-x').onclick = closeDlg;
    } catch (err) { toast(err.message, true); }
    renderAdmin();
  };
  $('#a-ppl').addEventListener('click', pinClick);
  $('#a-vhead').addEventListener('change', async e => {
    const s = e.target.closest('[data-agsel]'); if (!s) return;
    const uid = s.dataset.agsel, p = all.find(x => x.uid === uid); if (!p) return;
    const antes = p.profile.ag;
    try { await api('/api/admin/agencia', { method: 'POST', body: { id: uid, ag: s.value } }); p.profile.ag = s.value; toast(s.value ? `Agência: ${s.value}.` : 'Agência retirada.'); renderAdmin(); }
    catch (err) { p.profile.ag = antes; toast(err.message, true); renderAdmin(); }
  });
  $('#a-vhead').addEventListener('click', e => {
    if (e.target.closest('#v-back')) return fecharVol();
    const fo = e.target.closest('[data-fotos]'); if (fo) { amode = 'fot'; gsel = fo.dataset.fotos; open = null; renderAdmin(); return; }
    pinClick(e);
  });
  $('#a-vol').addEventListener('click', e => { if (e.target.closest('a')) return; const tr = e.target.closest('tr.vx'); if (tr) abrirVol(tr.dataset.v); });
  $('#a-vol').addEventListener('keydown', e => { if (e.key !== 'Enter' && e.key !== ' ') return; const tr = e.target.closest('tr.vx'); if (tr) { e.preventDefault(); abrirVol(tr.dataset.v); } });
  $('#a-mode-vol').onclick = () => setMode('vol');
  $('#a-mode-all').onclick = () => setMode('all');
  $('#a-mode-fot').onclick = () => setMode('fot');
  $('#a-mode-cal').onclick = () => setMode('cal');
  $('#a-mode-col').onclick = () => setMode('col');
  $('#a-col').addEventListener('click', e => {
    if (e.target.closest('[data-colxls]')) return colCSV();
    if (e.target.closest('[data-colpdf]')) return colPDF();
    const fi = e.target.closest('[data-ficha]'); if (fi) { amode = 'vol'; abrirVol(fi.dataset.ficha); }
  });
  $('#a-cal').addEventListener('click', calClick);
  $('#a-gal').addEventListener('click', e => {
    const z = e.target.closest('[data-zip]'); if (z) { descarregarZip(z.dataset.zip, z); return; }
    const fi = e.target.closest('[data-ficha]'); if (fi) { amode = 'vol'; abrirVol(fi.dataset.ficha); return; }
    if (e.target.closest('[data-gx]')) { gsel = null; renderAdmin(); }
  });
  $('#fl-o').addEventListener('change', renderAdmin);
  for (const id of ['#fl-a', '#fl-g', '#fl-p', '#fl-s', '#fl-v']) $(id).addEventListener('change', renderAdmin);
  $('#a-bulk').addEventListener('click', async e => {
    const b = e.target.closest('[data-bulk]'); if (!b) return;
    const k = b.dataset.bulk, f = filtros(), F = rows().filter(x => actMatch(x, f));
    if (k === 'limpar') { marcadas.clear(); return renderAdmin(); }
    if (k === 'completas') { F.filter(x => x.a.estado === 'Realizada' && complete(x.g, x.a) && valEst(x) === 'Por validar').forEach(x => marcadas.add(x.a.id)); return renderAdmin(); }
    if (k === 'todas') { F.forEach(x => marcadas.add(x.a.id)); return renderAdmin(); }
    const ids = [...marcadas]; if (!ids.length) return;
    let nota;
    if (k !== 'Validada') { nota = $('#bulk-nota').value.trim() || undefined; }
    await validar(ids, k, nota); marcadas.clear(); renderAdmin();
  });
  $('#fl-q').addEventListener('input', renderAdmin);
  $('#me-pdf-plan').onclick = () => pdfMeu('plan');
  $('#me-pdf-rep').onclick = () => pdfMeu('rep');
  $('#a-pdf-plan').onclick = () => pdfPainel('plan');
  $('#a-pdf-rep').onclick = () => pdfPainel('rep');
  logoData().then(l => { const im = $('#logo'); if (l) im.src = l.url; im.classList.add('ok'); });
  $('#k-load').onclick = koboLoad;
  $('#k-f').addEventListener('change', koboLoad);
  $('#b-ref').onclick = async () => { try { await loadAdmin(); renderAdmin(); toast('Dados actualizados.'); } catch (e) { toast(e.message, true); } };

  load();
}
