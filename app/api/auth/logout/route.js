import { clearSession } from '@/lib/auth';
import { ok } from '@/lib/util';
export async function POST() { await clearSession(); return ok({ ok: true }); }
