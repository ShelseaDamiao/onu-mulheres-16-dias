import { neon } from '@neondatabase/serverless';

let _sql;
export function sql() {
  if (!_sql) {
    const url = process.env.DATABASE_URL || process.env.POSTGRES_URL;
    if (!url) throw new Error('DATABASE_URL não configurada');
    _sql = neon(url);
  }
  return _sql;
}

let ready;
// Cria as tabelas automaticamente na primeira utilização.
export function ensure() {
  if (!ready) {
    ready = (async () => {
      const q = sql();
      await q`CREATE TABLE IF NOT EXISTS participants (
        id TEXT PRIMARY KEY,
        nome TEXT NOT NULL,
        grupo TEXT NOT NULL,
        org TEXT,
        contacto TEXT UNIQUE NOT NULL,
        prov TEXT,
        dist TEXT,
        tor BOOLEAN DEFAULT false,
        pin_hash TEXT NOT NULL,
        falhas INT DEFAULT 0,
        bloqueado_ate TIMESTAMPTZ,
        criado TIMESTAMPTZ DEFAULT now()
      )`;
      await q`CREATE TABLE IF NOT EXISTS activities (
        id TEXT PRIMARY KEY,
        participant_id TEXT NOT NULL REFERENCES participants(id) ON DELETE CASCADE,
        dados JSONB NOT NULL,
        validacao TEXT DEFAULT 'Por validar',
        nota_val TEXT,
        criado TIMESTAMPTZ DEFAULT now(),
        actualizado TIMESTAMPTZ DEFAULT now()
      )`;
      await q`CREATE INDEX IF NOT EXISTS activities_participant ON activities(participant_id)`;
      await q`ALTER TABLE participants ADD COLUMN IF NOT EXISTS email TEXT`;
      await q`ALTER TABLE participants ADD COLUMN IF NOT EXISTS whatsapp TEXT`;
      await q`CREATE INDEX IF NOT EXISTS participants_email ON participants(email)`;
      await q`ALTER TABLE participants ADD COLUMN IF NOT EXISTS agencia TEXT`;
      // Envio automático para o Kobo
      await q`ALTER TABLE activities ADD COLUMN IF NOT EXISTS kobo_iid TEXT`;
      await q`ALTER TABLE activities ADD COLUMN IF NOT EXISTS kobo_em TIMESTAMPTZ`;
      await q`ALTER TABLE activities ADD COLUMN IF NOT EXISTS kobo_erro TEXT`;
      await q`ALTER TABLE activities ADD COLUMN IF NOT EXISTS kobo_lock TIMESTAMPTZ`;
      // Actividades com relato ou evidências passam a "Realizada" (excepto canceladas).
      await q`UPDATE activities SET dados = jsonb_set(dados, '{estado}', '"Realizada"')
        WHERE coalesce(dados->>'estado', 'Planificada') IN ('Planificada', 'Adiada')
          AND (jsonb_array_length(coalesce(dados->'ev', '[]'::jsonb)) > 0 OR coalesce(dados->'r'->>'desc', '') <> '' OR coalesce(dados->'r'->>'links', '') <> '')`;
    })().catch(e => { ready = null; throw e; });
  }
  return ready;
}
