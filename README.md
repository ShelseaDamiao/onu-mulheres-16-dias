# 16 Dias de Activismo · Planificação e Reporte (ONU Mulheres Moçambique)

Sistema web onde activistas, líderes comunitários sentinela, jornalistas e influenciadores:

- se registam com telefone ou e-mail e um PIN;
- planificam cada actividade (tipo, local, província, distrito, data, horário, público-alvo);
- relatam cada actividade (pessoas alcançadas por sexo/idade, audiência ou métricas digitais, relato, questões, lições, links);
- carregam evidências (listas de presença, fotografias, capturas de ecrã, áudio, vídeo, PDF).

A equipa da ONU Mulheres entra com uma senha e vê o painel (incluindo os dados do formulário KoboToolbox, com descarga em CSV): totais, actividades por província e tipo, filtros, detalhe de cada relato com as evidências, validação com comentário para o participante, reposição de PIN e descarga em CSV (abre no Excel).

**Tecnologia:** Next.js 15 · Postgres (Neon) · Vercel Blob para ficheiros. As tabelas são criadas automaticamente na primeira utilização.

---

## Publicar na Vercel (cerca de 15 minutos)

### 1. Pôr o código no GitHub
1. Em https://github.com/new crie um repositório (ex.: `onu-mulheres-16-dias`), de preferência **privado**.
2. Carregue esta pasta: no próprio GitHub, “uploading an existing file”, arraste todos os ficheiros e pastas (excepto `node_modules` e `.next`), e faça *Commit*.
   Ou pela linha de comandos:
   ```bash
   git init && git add . && git commit -m "Sistema 16 Dias"
   git branch -M main
   git remote add origin https://github.com/<sua-conta>/onu-mulheres-16-dias.git
   git push -u origin main
   ```

### 2. Importar na Vercel
1. Em https://vercel.com/new escolha **Import Git Repository** e seleccione o repositório.
2. Framework: **Next.js** (detectado automaticamente). Ainda **não** carregue em *Deploy* se a Vercel deixar adicionar variáveis já; pode também fazer o primeiro deploy e configurar a seguir.

### 3. Ligar a base de dados e o armazenamento (no projecto, separador **Storage**)
1. **Create Database → Neon (Postgres)** → ligar ao projecto. Isto cria a variável `DATABASE_URL`.
2. **Create → Blob** (acesso **Private**) → ligar ao projecto. Isto cria a variável `BLOB_READ_WRITE_TOKEN`.

### 4. Variáveis de ambiente (Settings → Environment Variables)
| Nome | Valor |
| --- | --- |
| `SESSION_SECRET` | opcional: texto aleatório com 32+ caracteres (se faltar, deriva-se de `DATABASE_URL`) (ex.: gerar em https://generate-secret.vercel.app/32) |
| `ADMIN_PASSWORD` | senha forte da equipa ONU Mulheres (mín. 8 caracteres) |
| `KOBO_TOKEN` | token da API do KoboToolbox (Account Settings → Security → API Key) |
| `KOBO_SERVER` | opcional: `https://eu.kobotoolbox.org` se a conta for europeia (por omissão `https://kf.kobotoolbox.org`) |
| `KOBO_FORM` | opcional: ID do formulário a mostrar por defeito no painel |

### 5. Publicar
Separador **Deployments → Redeploy**. O endereço fica algo como `https://onu-mulheres-16-dias.vercel.app`. Pode ligar um domínio próprio em *Settings → Domains*.

### 6. Testar
1. Abra o endereço, registe um participante de teste, crie uma actividade, relate-a e carregue uma fotografia.
2. Clique em “Sair”, depois em “Acesso da equipa ONU Mulheres”, e entre com a `ADMIN_PASSWORD`.

---

## Notas
- **Privacidade:** cada participante só vê os seus dados. As evidências ficam num Vercel Blob **privado**: só abrem através do sistema, para o próprio participante ou para a equipa ONU Mulheres. Não carregue fotografias que identifiquem sobreviventes ou menores.
- **PIN esquecido:** no painel, tabela *Participantes* → *Repor PIN*. O novo PIN aparece uma única vez para comunicar ao participante.
- **Segurança:** 5 PINs errados bloqueiam o contacto por 15 minutos.
- **Fotografias grandes** são reduzidas no telemóvel antes de enviar, para poupar dados.
- **Custos:** os planos gratuitos (Hobby) da Vercel, Neon e Blob chegam para uma campanha deste tamanho; a Vercel pede o plano Pro para uso por organizações.

## Desenvolvimento local
```bash
cp .env.example .env.local   # preencher as 4 variáveis
npm install
npm run dev
```
