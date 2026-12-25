import { FieldType, toDataFrame, type DataFrame } from '@grafana/data';
import { receive } from './receive';

const T = 1766534400000;
const at = (n: number[]) => n.map((i) => T + i * 300000);
const frame = (o: Record<string, unknown[]>): DataFrame =>
  toDataFrame({
    fields: Object.entries(o).map(([name, values]) => ({
      name,
      values,
      type: name === 'time' ? FieldType.time : name === 'host' ? FieldType.string : FieldType.number,
    })),
  });
const six = [0, 1, 2, 3, 4, 5];

describe('receive', () => {
  it('시간, 측정값, 기준값을 알아서 고른다', () => {
    const r = receive([frame({ time: at(six), baseline_ms: [9, 9, 9, 9, 9, 9], latency_ms: [1, 2, 3, 4, 5, 6] })]);
    expect(r).toMatchObject({
      status: 'ready',
      count: 6,
      value: 'latency_ms',
      baseline: 'baseline_ms',
      baselineFrom: 'field',
    });
    expect(r.points[2]).toEqual({ t: T + 600000, v: 3, b: 9 });
  });
  it('단위와 소수점 설정을 그대로 넘긴다', () => {
    const f = frame({ time: at(six), v: six });
    f.fields[1].config = { unit: 'ms', decimals: 2 };
    expect(receive([f])).toMatchObject({ unit: 'ms', decimals: 2 });
  });
  it('기준값이 없으면 만들지 않는다', () => {
    const r = receive([frame({ time: at(six), v: six })]);
    expect(r.baselineFrom).toBe('none');
    expect(r.points.every((p) => p.b === null)).toBe(true);
  });
  it('숫자 하나로 정한 기준은 기준 항목이 없을 때만 쓴다', () => {
    expect(receive([frame({ time: at(six), v: six })], { threshold: 3 })).toMatchObject({ baselineFrom: 'threshold' });
    expect(receive([frame({ time: at(six), v: six, baseline: six })], { threshold: 3 }).points[1].b).toBe(1);
    expect(receive([frame({ time: at(six), v: six })], { threshold: 0 }).points[0].b).toBe(0);
    expect(receive([frame({ time: at(six), v: six })], { threshold: NaN }).baselineFrom).toBe('none');
  });
  it('뒤섞인 시간, 겹친 시각, 빈 값, 음수를 다룬다', () => {
    const f = frame({ time: [...at([3, 0, 1, 2, 4, 5, 5]), null], v: [3, 0, null, NaN, Infinity, 50, -5, 1] });
    const before = JSON.stringify(f.fields.map((x) => x.values));
    const r = receive([f]);
    expect(r.points.map((p) => p.v)).toEqual([0, null, null, 3, null, -5]);
    expect(r.fixed).toEqual({ sorted: true, duplicated: 1, empty: 3, noTime: 1 });
    expect(r.status).toBe('few');
    expect(JSON.stringify(f.fields.map((x) => x.values))).toBe(before);
  });
  it('기준값이 다른 표에 있어도 시각으로 짝을 맞춘다', () => {
    const r = receive([frame({ time: at(six), v: six }), frame({ time: at([5, 1]), baseline: [50, 10] })]);
    expect(r.points.map((p) => p.b)).toEqual([null, 10, null, null, null, 50]);
  });
  it('쓸 수 없는 데이터는 이유를 구분한다', () => {
    expect(receive([]).status).toBe('no-data');
    expect(receive([frame({ time: [], v: [] })]).status).toBe('no-data');
    expect(receive([frame({ v: six })]).status).toBe('no-time');
    expect(receive([frame({ time: at(six), host: ['a', 'b', 'c', 'd', 'e', 'f'] })]).status).toBe('no-value');
    expect(receive([frame({ time: at(six), v: [null, null, null, null, null, null] })]).status).toBe('no-value');
    expect(receive([frame({ time: at([0, 1, 2]), v: [1, 2, 3] })]).status).toBe('few');
    expect(receive([frame({ time: at(six), v: six })], { valueField: '없는 항목' }).status).toBe('no-value');
  });
  it('10만 개를 1초 안에 정리한다', () => {
    const n = Array.from({ length: 100000 }, (_, i) => i);
    const f = frame({ time: at(n), v: n });
    const s = performance.now();
    expect(receive([f]).count).toBe(100000);
    expect(performance.now() - s).toBeLessThan(1000);
  });
});
