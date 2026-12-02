import { sql, ensure } from '@/lib/db';

// Ficheiros guardados na própria base de dados (Neon), em partes de até 2,5 MB.
// Substitui o Vercel Blob para os carregamentos novos. Referência guardada na actividade: "db:<id>".
export const PARTE = 2.5 * 1024 * 1024;
export const MAX_DB = 30 * 1024 * 1024;
export const TIPOS = /^(image\/(jpeg|png|webp|heic|heif)|application\/pdf|video\/(mp4|webm|quicktime)|audio\/(mpeg|mp4|ogg|wav|x-m4a|aac))$/;
export const isDbRef = u => typeof u === 'string' && /^db:f[a-f0-9]{20}$/.test(u);
export const dbId = u => u.slice(3);

let pronto;
export function ensureFicheiros() {
  if (!pronto) {
    pronto = (async () => {
      await ensure();
      const q = sql();
      await q`CREATE TABLE IF NOT EXISTS ficheiros (
        id TEXT PRIMARY KEY, pid TEXT NOT NULL, tipo TEXT NOT NULL, nome TEXT, tam INT NOT NULL,
        partes INT NOT NULL, completo BOOLEAN DEFAULT false, criado TIMESTAMPTZ DEFAULT now())`;
      await q`CREATE TABLE IF NOT EXISTS ficheiro_partes (
        fid TEXT NOT NULL REFERENCES ficheiros(id) ON DELETE CASCADE, n INT NOT NULL, dados BYTEA NOT NULL,
        PRIMARY KEY (fid, n))`;
    })().catch(e => { pronto = null; throw e; });
  }
  return pronto;
}

export async function infoFicheiro(id) {
  await ensureFicheiros();
  const [f] = await sql()`SELECT id, pid, tipo, nome, tam, partes, completo FROM ficheiros WHERE id = ${id}`;
  return f || null;
}

export async function lerParte(id, n) {
  const [r] = await sql()`SELECT encode(dados, 'base64') AS b FROM ficheiro_partes WHERE fid = ${id} AND n = ${n}`;
  return r ? Buffer.from(r.b, 'base64') : null;
}

// Lê o ficheiro inteiro (usado no envio para o Kobo).
export async function lerFicheiro(id) {
  const f = await infoFicheiro(id);
  if (!f?.completo) return null;
  const bufs = [];
  for (let n = 0; n < f.partes; n++) { const b = await lerParte(id, n); if (!b) return null; bufs.push(b); }
  return { info: f, buf: Buffer.concat(bufs) };
}
