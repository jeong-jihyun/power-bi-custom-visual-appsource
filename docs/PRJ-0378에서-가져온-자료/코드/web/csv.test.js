import { describe, expect, it } from 'vitest';
import { receive } from '../../plugin/src/core/receive.ts';
import { parseTime, toFrames } from './csv.js';
import { SAMPLES } from './samples.js';

const run = (id) => receive(toFrames(SAMPLES.find((s) => s.id === id).text));

describe('체험 페이지 데이터', () => {
  it('예시마다 정해진 결과가 나온다', () => {
    expect(run('ok')).toMatchObject({ status: 'ready', count: 79, baselineFrom: 'field' });
    expect(run('nobase')).toMatchObject({ status: 'ready', count: 79, baselineFrom: 'none' });
    expect(run('messy')).toMatchObject({ status: 'ready', count: 75, fixed: { sorted: true, duplicated: 1, empty: 4, noTime: 0 } });
    expect(run('few').status).toBe('few');
    expect(run('notime').status).toBe('no-time');
    expect(run('empty').status).toBe('no-data');
  });
  it('엑셀에서 복사한 탭 구분과 날짜를 읽는다', () => {
    const f = toFrames('시각\t처리시간\n2026-12-24 09:00\t1.5\n2026-12-24 09:05\t-2');
    expect(f[0].fields.map((x) => x.type)).toEqual(['time', 'number']);
    expect(f[0].fields[1].values).toEqual([1.5, -2]);
  });
  it('잘못된 시각은 시간으로 보지 않는다', () => {
    expect(parseTime('25:00')).toBeNull();
    expect(parseTime('abc')).toBeNull();
    expect(toFrames('')).toEqual([]);
  });
});
