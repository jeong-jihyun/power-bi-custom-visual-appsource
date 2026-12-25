import type { DataFrame, Field } from '@grafana/data';

/** 비교에 필요한 최소 측정 수. 설계서에서 아직 정하지 않은 값이라 임시로 5를 쓴다. */
export const MIN_SAMPLES = 5;

export interface ReceiveOptions {
  timeField?: string;
  valueField?: string;
  baselineField?: string;
  /** 숫자 하나로 정한 기준. 기준 항목(baselineField)이 있으면 쓰지 않는다. */
  threshold?: number | null;
}

export interface Point {
  t: number;
  /** null = 그 시각의 값이 비어 있음 */
  v: number | null;
  b: number | null;
}

export type Status = 'ready' | 'no-data' | 'no-time' | 'no-value' | 'few';
export type BaselineFrom = 'field' | 'threshold' | 'none';

export interface Received {
  status: Status;
  points: Point[];
  /** 값이 들어 있는 측정 수 */
  count: number;
  time?: string;
  value?: string;
  baseline?: string;
  baselineFrom: BaselineFrom;
  /** 받은 데이터를 어떻게 다듬었는지 */
  fixed: { sorted: boolean; duplicated: number; empty: number; noTime: number };
  unit?: string;
  decimals?: number;
}

/** Grafana DataFrame에서 이 계산에 필요한 부분만 */
export type FrameLike = Pick<DataFrame, 'fields' | 'length'> & { name?: string };
type NameOf = (field: Field, frame: FrameLike) => string;

const plainName: NameOf = (f) => f.config?.displayName || f.name;
const isBaselineName = (n: string) => /baseline|threshold|기준/i.test(n);
const num = (x: unknown): number | null => (typeof x === 'number' && Number.isFinite(x) ? x : null);

/**
 * Grafana가 건네준 표에서 시간, 측정값, 기준값을 골라 한 줄로 정리한다.
 * 받은 데이터는 바꾸지 않으며, 기준값이 없으면 만들어 내지 않는다.
 */
export function receive(series: FrameLike[], o: ReceiveOptions = {}, nameOf: NameOf = plainName): Received {
  const out: Received = {
    status: 'no-data',
    points: [],
    count: 0,
    baselineFrom: 'none',
    fixed: { sorted: false, duplicated: 0, empty: 0, noTime: 0 },
  };
  const frames = series.filter((f) => f.length > 0 && f.fields.length > 0);
  if (!frames.length) {
    return out;
  }

  const timeOf = (fr: FrameLike) =>
    fr.fields.find((f) => f.type === 'time' && (!o.timeField || nameOf(f, fr) === o.timeField));
  if (!frames.some(timeOf)) {
    return { ...out, status: 'no-time' };
  }

  const cols = frames.flatMap((fr) => {
    const time = timeOf(fr);
    return time
      ? fr.fields
          .filter((f) => f.type === 'number')
          .map((f) => ({ time, f, name: nameOf(f, fr), timeName: nameOf(time, fr) }))
      : [];
  });
  const main = o.valueField
    ? cols.find((c) => c.name === o.valueField)
    : cols.find((c) => c.name !== o.baselineField && !isBaselineName(c.name));
  if (!main) {
    return { ...out, status: 'no-value' };
  }
  const base = o.baselineField
    ? cols.find((c) => c.name === o.baselineField)
    : cols.find((c) => c !== main && isBaselineName(c.name));

  // 기준값이 다른 표에 있어도 같은 시각끼리 짝을 맞춘다
  const baseAt = new Map<number, number | null>();
  base?.time.values.forEach((t: unknown, i: number) => {
    const at = num(t);
    if (at !== null) {
      baseAt.set(at, num(base.f.values[i]));
    }
  });
  const threshold = base ? null : num(o.threshold);

  const byTime = new Map<number, Point>();
  let last = -Infinity;
  for (let i = 0; i < main.time.values.length; i++) {
    const t = num(main.time.values[i]);
    if (t === null) {
      out.fixed.noTime++;
      continue;
    }
    if (t < last) {
      out.fixed.sorted = true;
    }
    last = Math.max(last, t);
    if (byTime.has(t)) {
      out.fixed.duplicated++;
    }
    byTime.set(t, { t, v: num(main.f.values[i]), b: base ? (baseAt.get(t) ?? null) : threshold });
  }

  const points = [...byTime.values()].sort((a, b) => a.t - b.t);
  const count = points.filter((p) => p.v !== null).length;
  out.fixed.empty = points.length - count;
  const baselineFrom: BaselineFrom = points.some((p) => p.b !== null) ? (base ? 'field' : 'threshold') : 'none';
  return {
    ...out,
    status: count === 0 ? 'no-value' : count < MIN_SAMPLES ? 'few' : 'ready',
    points,
    count,
    time: main.timeName,
    value: main.name,
    baseline: base?.name,
    baselineFrom,
    unit: main.f.config?.unit,
    decimals: main.f.config?.decimals ?? undefined,
  };
}
