// 모두 예시 데이터. 주문 처리 시간(ms)을 5분마다 잰 것으로 가정한다.
const N = 79;
const hhmm = (i) => {
  const m = 540 + i * 5;
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
};
const HUMP = { 16: 345, 17: 410, 18: 455, 19: 372, 60: 420, 61: 560, 62: 655, 63: 720, 64: 690, 65: 610, 66: 520, 67: 430, 68: 350 };
export const latency = Array.from({ length: N }, (_, i) => {
  const w = Math.sin(i * 1.7) * 14 + Math.sin(i * 0.61) * 11 + Math.sin(i * 3.1) * 6;
  return HUMP[i] ?? Math.round(i < 6 ? 368 + w * 0.8 : i < 8 ? 275 + w : i >= 73 ? 345 + w * 0.7 : 252 + w);
});
export const baseline = Array.from({ length: N }, (_, i) => (i < 6 ? 420 : i >= 72 ? 380 : 310));
const all = Array.from({ length: N }, (_, i) => i);
const csv = (head, rows) => [head, ...rows].join('\n');
const full = (ix) => csv('time,latency_ms,baseline_ms', ix.map((i) => `${hhmm(i)},${latency[i]},${baseline[i]}`));

const messy = [...all.slice(40), ...all.slice(0, 40)].map((i) => `${hhmm(i)},${i >= 30 && i <= 33 ? '' : latency[i]},${baseline[i]}`);
messy.push(`${hhmm(50)},${latency[50]},${baseline[50]}`);

export const SAMPLES = [
  { id: 'ok', name: '정상 데이터', text: full(all) },
  { id: 'nobase', name: '기준값 없음', text: csv('time,latency_ms', all.map((i) => `${hhmm(i)},${latency[i]}`)) },
  { id: 'messy', name: '뒤섞이고 빈 데이터', text: csv('time,latency_ms,baseline_ms', messy) },
  { id: 'few', name: '3개뿐인 데이터', text: full([0, 1, 2]) },
  { id: 'notime', name: '시간 항목 없음', text: csv('host,latency_ms', ['A', 'B', 'C', 'D', 'E', 'F'].map((h, i) => `${h},${latency[i]}`)) },
  { id: 'empty', name: '데이터 없음', text: 'time,latency_ms,baseline_ms' },
];
