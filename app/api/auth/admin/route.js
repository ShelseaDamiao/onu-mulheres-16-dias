import { timingSafeEqual, createHash } from 'node:crypto';
import { setSession } from '@/lib/auth';
import { ok, fail } from '@/lib/util';

let tentativas = 0, ultimo = 0;
export async function POST(req) {
  const b = await req.json().catch(() => ({}));
  const want = process.env.ADMIN_PASSWORD || '';
  if (want.length < 8) return fail('ADMIN_PASSWORD não está configurada no servidor.', 500);
  if (Date.now() - ultimo < 60000 && tentativas >= 5) return fail('Demasiadas tentativas. Aguarde um minuto.', 429);
  const h = s => createHash('sha256').update(String(s)).digest();
  if (!timingSafeEqual(h(b.password || ''), h(want))) { tentativas++; ultimo = Date.now(); return fail('Senha incorrecta.', 401); }
  tentativas = 0;
  await setSession({ role: 'admin' });
  return ok({ ok: true });
}
