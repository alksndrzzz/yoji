// FORK: «Пульт» settings of the «Агенты» tab: the server's URL and the Bearer token, kept on this computer only, never in
// Convex. The token is sealed with safeStorage where this computer seals secrets (config.ts), else kept in a file only
// this user account can read (0600), the way session.ts keeps the sign-in. The window never gets the token back.
import { app } from 'electron';
import { chmodSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { callPult, pultUrlProblem, PultError, type PultSettings } from '../shared/pultClient';
import { seal, sealing, unseal } from './config';

interface Saved { url: string; enc?: string; token?: string }
export type PultStatus = { url: string } | null;

const file = () => join(app.getPath('userData'), 'pult.json');

function load(): PultSettings | null {
  try {
    const s = JSON.parse(readFileSync(file(), 'utf8')) as Saved;
    const token = s.enc ? unseal(s.enc) : (s.token ?? '');
    return s.url && token ? { url: s.url, token } : null;
  } catch {
    return null;
  }
}

export const pultStatus = (): PultStatus => {
  const s = load();
  return s ? { url: s.url } : null;
};

/** Saves the server and the token; answers the problem with them, or null. */
export function pultSave(url: string, token: string): string | null {
  const bad = pultUrlProblem(url);
  if (bad) return bad;
  if (!token.trim()) return 'Введите токен Пульта';
  const enc = sealing() ? seal(token.trim()) : undefined;
  const saved: Saved = enc ? { url: url.trim(), enc } : { url: url.trim(), token: token.trim() };
  mkdirSync(dirname(file()), { recursive: true });
  writeFileSync(file(), JSON.stringify(saved), { mode: 0o600 });
  chmodSync(file(), 0o600);
  return null;
}

export const pultClear = (): void => rmSync(file(), { force: true });

/** One tool call to the saved server; the answer, or `{ error, status }` (401 = not signed in). */
export async function pultCall(tool: string, args: Record<string, unknown>): Promise<{ ok: true; value: unknown } | { ok: false; error: string; status: number }> {
  const s = load();
  if (!s) return { ok: false, error: 'Пульт не подключён', status: 0 };
  try {
    return { ok: true, value: await callPult(s, tool, args) };
  } catch (e) {
    return e instanceof PultError ? { ok: false, error: e.message, status: e.status } : { ok: false, error: e instanceof Error ? e.message : String(e), status: 0 };
  }
}
