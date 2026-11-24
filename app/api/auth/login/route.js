import bcrypt from 'bcryptjs';
import { sql, ensure } from '@/lib/db';
import { setSession } from '@/lib/auth';
import { ok, fail, normContacto } from '@/lib/util';

export async function POST(req) {
  const b = await req.json().catch(() => ({}));
  const contacto = normContacto(b.cont), pin = String(b.pin || '');
  if (!contacto || !pin) return fail('Indique o contacto e o PIN.');
  await ensure();
  const q = sql();
  const [p] = await q`SELECT id, pin_hash, falhas, bloqueado_ate FROM participants WHERE contacto = ${contacto}`;
  if (!p) return fail('Contacto ou PIN incorrecto.', 401);
  if (p.bloqueado_ate && new Date(p.bloqueado_ate) > new Date()) return fail('Demasiadas tentativas. Tente novamente dentro de 15 minutos.', 429);
  if (!(await bcrypt.compare(pin, p.pin_hash))) {
    const f = (p.falhas || 0) + 1;
    if (f >= 5) await q`UPDATE participants SET falhas = 0, bloqueado_ate = now() + interval '15 minutes' WHERE id = ${p.id}`;
    else await q`UPDATE participants SET falhas = ${f} WHERE id = ${p.id}`;
    return fail('Contacto ou PIN incorrecto.', 401);
  }
  await q`UPDATE participants SET falhas = 0, bloqueado_ate = NULL WHERE id = ${p.id}`;
  await setSession({ role: 'p', pid: p.id });
  return ok({ ok: true });
}
