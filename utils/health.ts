export interface HealthRecord { id: string; name: string; given: string; due: string; notifIds?: string[] }
export interface WeightEntry { id: string; date: string; kg: number }
export type Status = 'overdue' | 'soon' | 'ok';

const DAY = 86400000;
export const SOON_DAYS = 30;

// Strict YYYY-MM-DD parser (rejects things like 2026-02-31).
export function parseDate(s: string): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s.trim());
  if (!m) return null;
  const d = new Date(+m[1], +m[2] - 1, +m[3]);
  return d.getFullYear() === +m[1] && d.getMonth() === +m[2] - 1 && d.getDate() === +m[3] ? d : null;
}
export const fmt = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
// Adds months without overflowing: Jan 31 + 1 month is Feb 28 (not Mar 3).
export const addMonths = (d: Date, n: number) => {
  const x = new Date(d.getFullYear(), d.getMonth() + n, 1);
  const lastDay = new Date(x.getFullYear(), x.getMonth() + 1, 0).getDate();
  x.setDate(Math.min(d.getDate(), lastDay));
  return x;
};

export function daysUntil(due: string): number {
  const d = parseDate(due);
  if (!d) return 9999;
  const t = new Date(); t.setHours(0, 0, 0, 0);
  return Math.round((d.getTime() - t.getTime()) / DAY);
}
export const statusOf = (due: string): Status => { const n = daysUntil(due); return n < 0 ? 'overdue' : n <= SOON_DAYS ? 'soon' : 'ok'; };
export const dueLabel = (due: string) => {
  const n = daysUntil(due);
  return n < 0 ? `${-n} day${n === -1 ? '' : 's'} overdue` : n === 0 ? 'Due today' : n === 1 ? 'Due tomorrow' : `Due in ${n} days`;
};
export function healthSummary(records: HealthRecord[]) {
  const out = { overdue: 0, soon: 0, ok: 0 };
  records.forEach((r) => { out[statusOf(r.due)]++; });
  return out;
}
