// Weekly drift probe: re-probes a rotating slice of the published Index and
// reports any endpoint whose grade changed versus the baseline. The worker has
// no persistent storage, so the result is returned (and logged) rather than
// written; the Index itself is rebuilt from a pull of this route.
import { ENDPOINTS } from './index-endpoints.mjs';
import { scanEndpoint } from './scan.mjs';

const N = 25;

export function pickSlice(weekNumber, n = N) {
  const total = ENDPOINTS.length;
  const start = ((weekNumber * n) % total + total) % total;
  const out = [];
  for (let i = 0; i < n; i++) out.push(ENDPOINTS[(start + i) % total]);
  return { week: weekNumber, start, slice: out };
}

export function isoWeek(d = new Date()) {
  const t = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
  const day = t.getUTCDay() || 7;
  t.setUTCDate(t.getUTCDate() + 4 - day);
  const yearStart = new Date(Date.UTC(t.getUTCFullYear(), 0, 1));
  return { year: t.getUTCFullYear(), week: Math.ceil(((t - yearStart) / 86400000 + 1) / 7) };
}

export async function runDrift({ week, timeoutMs = 5000, sleepMs = 300 } = {}) {
  const { week: w, start, slice } = pickSlice(week);
  const rows = [];
  for (const e of slice) {
    const r = await scanEndpoint(e.url, { timeoutMs });
    const grade = r.grade ?? 'F';
    rows.push({ url: e.url, baseline: e.grade, grade, changed: grade !== e.grade, defects: r.defects ?? [] });
    if (sleepMs) await new Promise((res) => setTimeout(res, sleepMs));
  }
  const changed = rows.filter((r) => r.changed);
  return { week: w, start, probed: rows.length, changed: changed.length, changed_rows: changed, rows };
}
