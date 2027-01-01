import type { ForceKind, RoundView, SessionView } from '../../shared/types.ts';
export class ApiError extends Error { constructor(readonly code: string, message: string) { super(message); } }
const KEY = 'jhoomka.session';
let token = localStorage.getItem(KEY) ?? '';
const pause = (ms: number) => new Promise(r => setTimeout(r, ms));
/** Safe to repeat: the server never charges the same request id twice. */
async function call<T>(path: string, body?: object, onRetry?: () => void): Promise<T> {
  for (let i = 0; ; i++) {
    try {
      const r = await fetch('/api/' + path, {
        method: 'POST', body: body && JSON.stringify(body), signal: AbortSignal.timeout(8000),
        headers: { ...(body && { 'content-type': 'application/json' }), ...(token && { authorization: 'Bearer ' + token }) },
      });
      const d = await r.json().catch(() => ({ code: 'offline', message: 'Connection lost.' }));
      if (r.ok) return d as T;
      if (!['offline', 'busy', 'server_error'].includes(d.code) || i >= 4) throw new ApiError(d.code, d.message);
    } catch (e) {
      if (e instanceof ApiError) throw e;
      if (i >= 4) throw new ApiError('offline', 'Could not reach Jhoomka. Check your connection and try again.');
    }
    onRetry?.(); await pause(400 * 2 ** i);
  }
}
export const api = {
  async session() { const s = await call<SessionView>('session'); token = s.token; localStorage.setItem(KEY, token); return s; },
  spin: (requestId: string, bet: number, force: ForceKind | undefined, retry: () => void) => call<RoundView>('spin', { requestId, bet, ...(force && { force }) }, retry),
  bonus: (roundId: string, path: number, retry: () => void) => call<RoundView>('bonus', { roundId, path }, retry),
  rescue: () => call<{ balance: number }>('rescue'),
  testCoins: () => call<{ balance: number }>('test-coins'),
};
