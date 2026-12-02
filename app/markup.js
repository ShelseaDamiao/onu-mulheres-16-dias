// Estrutura fixa da página. O conteúdo dinâmico é preenchido por app/ui.js.
export const MARKUP = `
<header class="band"><div class="wrap">
  <div class="brand"><span class="logo"><img id="logo" src="/logo-onu-mulheres.png" alt="ONU Mulheres — Para todas as mulheres e raparigas"></span><span class="camp">16 Dias de Activismo 2026</span><span class="sp"></span><div class="lang" role="group" aria-label="Idioma"><button type="button" data-lang="pt" aria-pressed="true" title="Português">PT</button><button type="button" data-lang="en" aria-pressed="false" title="English (UK)">EN</button></div><button type="button" id="b-adm" class="team-btn hide" aria-controls="f-adm" aria-expanded="false"><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path fill="currentColor" d="M12 2a5 5 0 0 0-5 5v3H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8a2 2 0 0 0-2-2h-1V7a5 5 0 0 0-5-5Zm-3 8V7a3 3 0 1 1 6 0v3H9Z"/></svg>Painel da equipa ONU Mulheres</button></div>
  <h1>Planificação e Reporte</h1>
  <p class="sub">Planifique cada actividade, relate o que aconteceu e carregue as evidências. 25 de Novembro a 10 de Dezembro de 2026 · Plano até 27 de Novembro · Relatos e evidências até 12 de Dezembro · ONU Mulheres Moçambique.</p>
  <div class="tabs" role="tablist">
    <button role="tab" id="tab-mine" aria-selected="true">As minhas actividades</button>
    <button role="tab" id="tab-admin" aria-selected="false" class="hide">Painel ONU Mulheres</button>
    <span class="sp"></span>
    <button id="b-out" class="hide" style="border:0;background:transparent;color:inherit;font:600 15px var(--ff);cursor:pointer;min-height:44px;padding:0 12px">Sair</button>
  </div>
</div></header>

<main class="band"><div class="wrap">
  <div id="status" class="note">A carregar…</div>

  <section id="v-login" class="hide">
    <form id="f-adm" class="card team-card hide">
      <h2>Painel da equipa ONU Mulheres</h2>
      <p style="color:var(--mute);margin:6px 0 0">Acesso reservado à equipa da ONU Mulheres e parceiros que acompanham as actividades.</p>
      <label for="a-pw">Senha da equipa</label><input id="a-pw" type="password" autocomplete="current-password" required>
      <div class="row" style="margin-top:12px"><button class="btn pri">Entrar no painel</button><button type="button" class="btn" id="a-x">Cancelar</button></div>
    </form>
    <div class="login">
      <div class="card">
        <h2>Entrar</h2>
        <p style="color:var(--mute);margin:6px 0 0">Já se registou? Use o seu telefone ou e-mail e o PIN.</p>
        <form id="f-login">
          <label for="l-cont">Telefone ou e-mail</label><input id="l-cont" autocomplete="username" placeholder="ex.: 84 123 4567" required>
          <label for="l-pin">PIN</label><input id="l-pin" type="password" inputmode="numeric" autocomplete="current-password" required>
          <div style="margin-top:16px"><button class="btn pri" style="width:100%">Entrar</button></div>
        </form>
        <p style="color:var(--mute);font-size:15px">Esqueceu o PIN? Peça ao ponto focal da ONU Mulheres para o repor.</p>
      </div>
      <div class="card">
        <h2>Registar-se</h2>
        <p style="color:var(--mute);margin:6px 0 0">Primeira vez? Crie o seu registo.</p>
        <form id="f-new">
          <label for="n-nome">Nome completo</label><input id="n-nome" required>
          <label for="n-grupo">Grupo</label><select id="n-grupo" required></select>
          <label for="n-ag">Agência responsável <small>(agência da ONU que o(a) acompanha)</small></label><select id="n-ag" required></select>
          <div class="g2">
            <div><label for="n-org">Organização / órgão / perfil</label><input id="n-org"></div>
            <div><label for="n-cont">Telefone <small>(usado para entrar)</small></label><input id="n-cont" type="tel" inputmode="tel" required autocomplete="tel" placeholder="ex.: 84 123 4567"></div>
            <div><label for="n-email">E-mail <small>(se tiver)</small></label><input id="n-email" type="email" autocomplete="email" placeholder="nome@exemplo.com"></div>
            <div><label for="n-wa">WhatsApp</label><input id="n-wa" type="tel" inputmode="tel" placeholder="ex.: 84 123 4567" required>
              <label class="chk"><input type="checkbox" id="n-wa-same" checked>É o mesmo número do telefone</label></div>
            <div><label for="n-prov">Província</label><select id="n-prov" required></select></div>
            <div><label for="n-dist">Distrito / cidade</label><input id="n-dist"></div>
            <div><label for="n-pin">Crie um PIN <small>(4 a 8 dígitos)</small></label><input id="n-pin" type="password" inputmode="numeric" autocomplete="new-password" required></div>
            <div><label for="n-pin2">Repita o PIN</label><input id="n-pin2" type="password" inputmode="numeric" autocomplete="new-password" required></div>
          </div>
          <label><input type="checkbox" id="n-tor" required style="width:auto;min-height:0;margin-right:8px">Li e aceito os Termos de Referência e o código de conduta.</label>
          <div style="margin-top:16px"><button class="btn pri" style="width:100%">Criar registo</button></div>
        </form>
      </div>
    </div>
  </section>

  <section id="v-reg" class="hide">
    <div class="card" style="max-width:720px">
      <h2>Editar registo</h2>
      <form id="f-reg">
        <label for="r-nome">Nome completo</label><input id="r-nome" required>
        <label for="r-grupo">Grupo</label><select id="r-grupo" required></select>
        <label for="r-ag">Agência responsável</label><select id="r-ag" required></select>
        <div class="g2">
          <div><label for="r-org">Organização / órgão / perfil</label><input id="r-org"></div>
          <div><label for="r-cont">Telefone <small>(não editável)</small></label><input id="r-cont" disabled></div>
          <div><label for="r-email">E-mail <small>(se tiver)</small></label><input id="r-email" type="email" autocomplete="email"></div>
          <div><label for="r-wa">WhatsApp</label><input id="r-wa" type="tel" inputmode="tel" required></div>
          <div><label for="r-prov">Província</label><select id="r-prov" required></select></div>
          <div><label for="r-dist">Distrito / cidade</label><input id="r-dist"></div>
        </div>
        <div class="row" style="margin-top:16px"><span class="sp"></span><button type="button" class="btn" id="r-cancel">Cancelar</button><button class="btn pri">Gravar</button></div>
      </form>
    </div>
  </section>

  <section id="v-mine" class="hide">
    <div class="row" style="margin-bottom:16px">
      <div><h2 id="me-name"></h2><div id="me-meta" style="color:var(--mute)"></div></div>
      <span class="sp"></span>
      <button class="btn sm pdf" id="me-pdf-plan" title="Descarregar em PDF a lista das actividades planificadas">Actividades</button>
      <button class="btn sm pdf" id="me-pdf-rep" title="Descarregar em PDF o relatório das actividades realizadas">Relatório</button>
      <button class="btn sm" id="b-prof">Editar registo</button>
      <button class="btn pri" id="b-new">+ Nova actividade</button>
    </div>
    <div class="stats" id="me-stats"></div>
    <div id="me-list"></div>
  </section>

  <section id="v-admin" class="hide">
    <div class="stats" id="a-stats"></div>
    <div class="row" style="margin:8px 0 12px">
      <div class="seg" role="tablist" aria-label="Vista do painel">
        <button role="tab" id="a-mode-vol" aria-selected="true">Por voluntário</button>
        <button role="tab" id="a-mode-all" aria-selected="false">Todas as actividades</button>
        <button role="tab" id="a-mode-cal" aria-selected="false">Calendário</button>
        <button role="tab" id="a-mode-fot" aria-selected="false">Fotografias</button>
        <button role="tab" id="a-mode-col" aria-selected="false">Colaboração</button>
      </div>
      <span class="sp"></span>
      <button class="btn sm" id="b-ref">Actualizar</button>
      <a class="btn sm" href="/api/admin/csv?t=acts" style="text-decoration:none">Descarregar Excel (actividades)</a>
      <a class="btn sm" href="/api/admin/csv?t=ppl" style="text-decoration:none">Descarregar Excel (participantes)</a>
      <button class="btn sm pdf" id="a-pdf-plan" title="PDF das actividades, segundo os filtros abaixo">Actividades</button>
      <button class="btn sm pdf" id="a-pdf-rep" title="PDF do relatório das actividades realizadas, segundo os filtros abaixo">Relatório</button>
    </div>
    <div class="g4" id="a-filt" style="margin-bottom:10px">
      <div><label for="fl-a">Agência</label><select id="fl-a"></select></div>
      <div><label for="fl-g">Grupo</label><select id="fl-g"></select></div>
      <div><label for="fl-p">Província</label><select id="fl-p"></select></div>
      <div><label for="fl-s">Situação</label><select id="fl-s"></select></div>
      <div><label for="fl-v">Validação</label><select id="fl-v"></select></div>
      <div><label for="fl-q">Pesquisar</label><input id="fl-q" placeholder="Nome, local, tipo…"></div>
      <div id="fl-o-box"><label for="fl-o">Ordenar voluntários</label><select id="fl-o">
        <option value="pend">Mais pendências primeiro</option>
        <option value="nome">Nome (A–Z)</option>
        <option value="acts">Mais actividades primeiro</option>
        <option value="sem">Sem actividades primeiro</option>
      </select></div>
    </div>
    <div id="a-vhead"></div>
    <div class="scroll" id="a-vol-box"><table class="stack" id="a-vol"></table></div>
    <div id="a-bulk" class="bulk hide" role="region" aria-label="Validar várias actividades"></div>
    <div class="scroll" id="a-tab-box"><table class="stack" id="a-tab"></table></div>
    <div id="a-gal" class="hide"></div>
    <div id="a-cal" class="hide"></div>
    <div id="a-col" class="hide"></div>
    <div id="a-ppl-box">
      <h2 style="margin-top:32px">Participantes</h2>
      <div class="scroll"><table class="stack" id="a-ppl"></table></div>
    </div>
    <div class="cols" style="margin-top:32px">
      <div class="card"><h3>Actividades por província</h3><div class="bars" id="a-prov"></div></div>
      <div class="card"><h3>Actividades por tipo</h3><div class="bars" id="a-type"></div></div>
      <div class="card"><h3>Voluntários por agência</h3><div class="bars" id="a-ag"></div></div>
    </div>
    <div id="k-box" class="hide">
    <h2 style="margin-top:32px">Dados do KoboToolbox</h2>
    <div class="card">
      <div class="row" style="align-items:end">
        <div style="flex:1;min-width:220px"><label for="k-f" style="margin-top:0">Formulário</label><select id="k-f"><option value="">A carregar…</option></select></div>
        <button class="btn sm" id="k-load">Ver dados</button>
        <a class="btn sm hide" id="k-csv" href="#" style="text-decoration:none">Descarregar CSV (Kobo)</a>
      </div>
      <p id="k-msg" style="color:var(--mute);margin:12px 0 0"></p>
      <div class="scroll"><table class="stack" id="k-tab"></table></div>
    </div>
    </div>
  </section>
</div></main>

<div class="ov" id="ov"><div class="dlg" role="dialog" aria-modal="true" id="dlg"></div></div>
<div class="toast" id="toast" role="status"></div>
`;
