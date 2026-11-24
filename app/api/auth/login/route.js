import bcrypt from 'bcryptjs';
import { sql, ensure } from '@/lib/db';
import { setSession } from '@/lib/auth';
import { ok, fail, normContacto, normTel } from '@/lib/util';

export async function POST(req) {
  const b = await req.json().catch(() => ({}));
  const contacto = normContacto(b.cont), tel = normTel(b.cont), pin = String(b.pin || '');
  if (!contacto || !pin) return fail('Indique o contacto e o PIN.');
  await ensure();
  const q = sql();
  // Entra com o telefone (em qualquer formato) ou com o e-mail registado.
  const [p] = contacto.includes('@')
    ? await q`SELECT id, pin_hash, falhas, bloqueado_ate FROM participants WHERE email = ${contacto} OR contacto = ${contacto} LIMIT 1`
    : await q`SELECT id, pin_hash, falhas, bloqueado_ate FROM participants WHERE contacto = ${tel} OR contacto = ${contacto} LIMIT 1`;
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
