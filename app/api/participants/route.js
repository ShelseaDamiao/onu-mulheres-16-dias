import { sql, ensure } from '@/lib/db';
import { getSession } from '@/lib/auth';
import { ok, fail } from '@/lib/util';

// Lista de voluntários registados, para escolher os membros de uma actividade em grupo.
// Só nome, grupo e província: os contactos ficam reservados à equipa.
export async function GET() {
  const s = await getSession();
  if (!s) return fail('Sem sessão', 401);
  await ensure();
  const ppl = await sql()`SELECT id, nome, grupo, prov FROM participants ORDER BY nome`;
  return ok({ people: ppl.filter(p => p.id !== s.pid) });
}
