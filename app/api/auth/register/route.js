import bcrypt from 'bcryptjs';
import { sql, ensure } from '@/lib/db';
import { setSession } from '@/lib/auth';
import { ok, fail, str, normTel, normEmail, newId, GRUPOS, PROV, AGENCIAS } from '@/lib/util';

export async function POST(req) {
  const b = await req.json().catch(() => ({}));
  const nome = str(b.nome, 120), grupo = b.grupo, contacto = normTel(b.cont), pin = String(b.pin || '');
  const email = normEmail(b.email), whatsapp = normTel(b.wa || b.cont);
  if (!nome || !GRUPOS.includes(grupo) || !PROV.includes(b.prov)) return fail('Preencha nome, grupo e província.');
  if (!AGENCIAS.includes(b.ag)) return fail('Escolha a agência responsável.');
  if (contacto.length < 9) return fail('Indique um número de telefone válido.');
  if (str(b.email) && !email) return fail('O e-mail não parece válido. Corrija-o ou deixe o campo vazio.');
  if (whatsapp.length < 9) return fail('Indique um número de WhatsApp válido.');
  if (!/^\d{4,8}$/.test(pin)) return fail('O PIN deve ter entre 4 e 8 dígitos.');
  if (!b.tor) return fail('É necessário aceitar os Termos de Referência.');
  await ensure();
  const q = sql();
  const ex = await q`SELECT id FROM participants WHERE contacto = ${contacto}`;
  if (ex.length) return fail('Já existe um registo com este telefone. Use “Entrar”.', 409);
  if (email) {
    const exe = await q`SELECT id FROM participants WHERE email = ${email} OR contacto = ${email}`;
    if (exe.length) return fail('Já existe um registo com este e-mail. Use “Entrar”.', 409);
  }
  const id = newId('p');
  const hash = await bcrypt.hash(pin, 10);
  await q`INSERT INTO participants (id, nome, grupo, org, contacto, email, whatsapp, prov, dist, agencia, tor, pin_hash)
          VALUES (${id}, ${nome}, ${grupo}, ${str(b.org, 160)}, ${contacto}, ${email || null}, ${whatsapp}, ${b.prov}, ${str(b.dist, 120)}, ${b.ag}, true, ${hash})`;
  await setSession({ role: 'p', pid: id });
  return ok({ ok: true });
}
