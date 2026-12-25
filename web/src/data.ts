// 모두 예시 데이터. 주문 처리 시간(ms)을 5분마다 잰 것으로 가정한다.
export type Lang = "ko" | "en";
export type Role = "time" | "value" | "baseline" | "group" | "size";
export interface Col { name: string; kind: "date" | "number" | "text"; date?: boolean; role?: Role; values: (number | string | number[] | null)[]; sample?: string; format?: string }
type Cell = string | number;
const N = 79, two = (n: number) => String(n).padStart(2, "0"), at = (i: number, m = 540 + i * 5) => `2026-12-25 ${two(Math.floor(m / 60))}:${two(m % 60)}`;
const HUMP: Record<number, number> = { 16: 345, 17: 410, 18: 455, 19: 372, 36: 236, 37: 243, 38: 250, 39: 256, 40: 265, 41: 273, 42: 281, 43: 290, 60: 420, 61: 560, 62: 655, 63: 720, 64: 690, 65: 610, 66: 520, 67: 430, 68: 350 };
const V = Array.from({ length: N }, (_, i) => { const w = Math.sin(i * 1.7) * 14 + Math.sin(i * 0.61) * 11 + Math.sin(i * 3.1) * 6; return HUMP[i] ?? Math.round(i < 6 ? 368 + w * 0.8 : i < 8 ? 275 + w : i >= 73 ? 345 + w * 0.7 : 252 + w); });
const B = V.map((_, i) => (i < 6 ? 420 : i >= 72 ? 380 : 310)), all = V.map((_, i) => i);
const table = (head: Cell[], rows: Cell[][]) => [head.join("\t"), ...rows.map((r) => r.join("\t"))].join("\n"), HEADS = { ko: ["측정시각", "처리시간(ms)", "기준(ms)"], en: ["Time", "Response time (ms)", "Baseline (ms)"] };
const messy: Cell[][] = [...all.slice(40), ...all.slice(0, 40)].map((i) => [at(i), i >= 30 && i <= 33 ? "" : V[i], B[i]]);
messy.push([at(50), V[50], B[50]]);
const big = (HEAD: string[]) => { const t0 = Date.UTC(2026, 0, 1); return table(HEAD, Array.from({ length: 30000 }, (_, i) => { const d = new Date(t0 + i * 900000).toISOString(); return [d.slice(0, 16).replace("T", " "), Math.round(260 + Math.sin(i / 96 * 6.28) * 40 + Math.sin(i * 1.7) * 14 + (i % 4111 === 9 ? 400 : 0)), 380]; })); };
const month = (HEAD: string[]) => table(HEAD, Array.from({ length: 720 }, (_, i) => { const h = i % 24, d = Math.floor(i / 24), busy = d % 7 < 5 && ((h >= 10 && h <= 12 && (d * 7) % 5 < 2) || (h >= 19 && h <= 21 && d % 6 === 3)); return [`2026-11-${two(d + 1)} ${two(h)}:00`, Math.round(210 + Math.sin((h - 6) / 24 * 6.28) * 45 + Math.sin(i * 1.7) * 9 + (busy ? 110 + (d * 37 + h * 19) % 190 : 0)), 310]; }));
const SHOPS: [string, string, number, number][] = [["강남", "Gangnam", 1.15, 31], ["판교", "Pangyo", 1, 24], ["부산", "Busan", 0.9, 19], ["대구", "Daegu", 0.8, 15], ["광주", "Gwangju", 0.72, 11]];
const shops = (HEAD: string[], en: boolean) => table([HEAD[0], en ? "Store" : "지점", HEAD[1], HEAD[2], en ? "Order count" : "처리 건수"], all.flatMap((i) => SHOPS.map(([ko, e, k, c], j) => { const q = V[(i + j * 17) % N], calm = q > 320 && j % 2 ? 262 + (q % 20) : q; return [at(i), en ? e : ko, Math.round(calm * k), B[i], Math.max(1, Math.round(c * (1 + Math.sin(i / 9 + j * 1.9) * 0.45)))]; })));
export interface Sample { id: string; name: Record<Lang, string>; /** 없으면 너무 커서 글자로 보여 주지 않는 예시 */ make?: (l: Lang) => string }
export const SAMPLES: Sample[] = [
  { id: "ok", name: { ko: "정상 데이터", en: "Normal" }, make: (l) => table(HEADS[l], all.map((i) => [at(i), V[i], B[i]])) },
  { id: "nobase", name: { ko: "기준값 없음", en: "No baseline" }, make: (l) => table(HEADS[l].slice(0, 2), all.map((i) => [at(i), V[i]])) },
  { id: "messy", name: { ko: "뒤섞이고 빈 데이터", en: "Messy, with blanks" }, make: (l) => table(HEADS[l], messy) },
  { id: "month", name: { ko: "한 달치", en: "One month" }, make: (l) => month(HEADS[l]) },
  { id: "shops", name: { ko: "지점별", en: "By store" }, make: (l) => shops(HEADS[l], l === "en") },
  { id: "big", name: { ko: "3만 개", en: "30,000 rows" }, make: (l) => big(HEADS[l]) },
  { id: "huge", name: { ko: "20만 개", en: "200,000 rows" } },
  { id: "few", name: { ko: "3개뿐", en: "Only 3 rows" }, make: (l) => table(HEADS[l], [0, 1, 2].map((i) => [at(i), V[i], B[i]])) },
  { id: "year", name: { ko: "연도만 있음", en: "Years only" }, make: (l) => table(l === "en" ? ["Year", "Sales"] : ["연도", "매출"], [[2022, 120], [2023, 180], [2024, 150], [2025, 210], [2026, 260]]) },
  { id: "empty", name: { ko: "비어 있음", en: "Empty" }, make: () => "" },
];
/** 글자로 옮기면 너무 커서 바로 넣는 큰 데이터. 5분마다 20만 번 잰 것(약 2년)으로 가정한다. */
export function huge(l: Lang): Col[] {
  const HEAD = HEADS[l];
  const n = 200000, t0 = Date.UTC(2025, 0, 1), at = Array.from({ length: n }, (_, i) => new Date(t0 + i * 300000)), v = at.map((_, i) => Math.round(260 + Math.sin(i / 288 * 6.28) * 40 + Math.sin(i * 1.7) * 14 + (i % 9973 > 9960 ? 300 : 0)));
  return [{ name: HEAD[0], kind: "date", date: true, role: "time", values: at.map((d) => [d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), d.getUTCHours(), d.getUTCMinutes(), 0]), sample: "2025-01-01 00:00" }, { name: HEAD[1], kind: "number", role: "value", values: v, sample: String(v[0]), format: '#,0" ms"' }, { name: HEAD[2], kind: "number", role: "baseline", values: v.map(() => 380), sample: "380", format: '#,0" ms"' }];
}
const time = (s: string): number[] | null => {
  const h = /^(\d{1,2}):(\d{2})(?::(\d{2}))?$/.exec(s); if (h) return +h[1] < 24 && +h[2] < 60 ? [1899, 11, 30, +h[1], +h[2], +(h[3] ?? 0)] : null;
  const d = /^(\d{4})[-/.]\s?(\d{1,2})[-/.]\s?(\d{1,2})\.?(?:[T ]\s*(\d{1,2}):(\d{2})(?::(\d{2}))?)?$/.exec(s); if (!d) return null;
  const r = [+d[1], +d[2] - 1, +d[3], +(d[4] ?? 0), +(d[5] ?? 0), +(d[6] ?? 0)], t = new Date(r[0], r[1], r[2], r[3], r[4], r[5]); return t.getMonth() === r[1] && t.getDate() === r[2] && t.getHours() === r[3] ? r : null;
};
const number = (s: string) => (/^[-+]?[\d,]*\.?\d+(e[-+]?\d+)?$/i.test(s) ? Number(s.replaceAll(",", "")) : NaN);
/** 엑셀에서 복사한 표나 쉼표 표를 읽어 파워BI가 주는 모양(날짜, 숫자, 글자)으로 나눈다 */
export function read(text: string): Col[] {
  const lines = text.split(/\r?\n/).filter((l) => l.trim()); if (!lines.length) return [];
  const sep = lines[0].includes("\t") ? "\t" : ",", split = (l: string): string[] => (sep === "\t" ? l.split(sep) : [...l.matchAll(/(?:^|,)(?:"((?:[^"]|"")*)"|([^,]*))/g)].map((m) => m[1]?.replaceAll('""', '"') ?? m[2])).map((c) => c.trim());
  const [head, ...body] = lines.map(split);
  const cols = head.map((name, k): Col => {
    const cells = body.map((r) => r[k] ?? ""), full = cells.filter(Boolean), every = (f: (c: string) => unknown) => full.length > 0 && full.every(f);
    if (every((c) => time(c))) return { name, kind: "date", date: true, values: cells.map((c) => (c ? time(c) : null)), sample: full[0] };
    if (every((c) => !Number.isNaN(number(c)))) return { name, kind: "number", values: cells.map((c) => (c ? number(c) : null)), sample: full[0], format: /ms/i.test(name) ? '#,0" ms"' : undefined };
    return { name, kind: "text", values: cells.map((c) => c || null), sample: full[0] };
  });
  // 첫 날짜 열은 시간, 이름에 기준이 든 숫자 열은 기준값, 나머지 첫 숫자 열은 측정값
  const isBase = (c: Col) => /기준|baseline|threshold/i.test(c.name), t = cols.find((c) => c.kind === "date") ?? cols[0];
  t.role = "time"; const b = cols.find((c) => c !== t && c.kind === "number" && isBase(c)); if (b) b.role = "baseline";
  const v = cols.find((c) => !c.role && c.kind === "number") ?? cols.find((c) => !c.role); if (v) v.role = "value";
  // 되풀이되는 글자 열은 구분, 건수나 수량이 든 숫자 열은 크기
  const g = cols.find((c) => !c.role && c.kind === "text" && new Set(c.values).size > 1 && new Set(c.values).size < c.values.length); if (g) g.role = "group";
  const s = cols.find((c) => !c.role && c.kind === "number" && /건수|수량|count|qty/i.test(c.name)); if (s) s.role = "size";
  return cols;
}
