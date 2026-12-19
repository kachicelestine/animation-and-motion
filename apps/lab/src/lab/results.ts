/** Manual test results, kept in localStorage so they survive reloads and navigation. */
export type Verdict = 'pass' | 'fail' | 'skip';
export interface Result {
  verdict: Verdict;
  note?: string;
  at: string;
  browser: string;
}

const KEY = 'lab:results:v1';

export function loadResults(): Record<string, Result> {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? '{}');
  } catch {
    return {};
  }
}

export function saveResult(id: string, verdict: Verdict | null, note?: string) {
  const all = loadResults();
  if (verdict === null) delete all[id];
  else all[id] = { verdict, note, at: new Date().toISOString(), browser: browserName() };
  localStorage.setItem(KEY, JSON.stringify(all));
  window.dispatchEvent(new CustomEvent('lab:results'));
}

export function clearResults() {
  localStorage.removeItem(KEY);
  window.dispatchEvent(new CustomEvent('lab:results'));
}

export function browserName(): string {
  const ua = navigator.userAgent;
  const m =
    ua.match(/(Edg)\/(\d+)/) ??
    ua.match(/(Firefox)\/(\d+)/) ??
    ua.match(/(Chrome)\/(\d+)/) ??
    ua.match(/Version\/(\d+).*(Safari)/);
  if (!m) return 'unknown';
  if (m[2] === 'Safari') return `Safari ${m[1]}`;
  return `${m[1] === 'Edg' ? 'Edge' : m[1]} ${m[2]}`;
}
