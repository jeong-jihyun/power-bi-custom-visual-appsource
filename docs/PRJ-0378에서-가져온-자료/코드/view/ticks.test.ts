import { ticks, timeTicks } from './SignalView';

describe('눈금', () => {
  it('값 눈금은 1·2·5 단위이고 모든 값을 담는다', () => {
    expect(ticks(0, 720, 4)).toEqual([0, 200, 400, 600, 800]);
    expect(ticks(-130, 410, 4)).toEqual([-200, 0, 200, 400, 600]);
    expect(ticks(0, 0, 4).length).toBeGreaterThan(1);
    expect(ticks(0, 0.03, 4)).toEqual([0, 0.01, 0.02, 0.03]);
  });
  it('시간 눈금은 정각에 맞춘다', () => {
    const t = Date.UTC(2026, 11, 24);
    expect(timeTicks(t, t + 6.5 * 3600e3, 8).map((x) => (x - t) / 3600e3)).toEqual([0, 1, 2, 3, 4, 5, 6]);
    expect(timeTicks(t + 60e3, t + 6.5 * 3600e3, 3).map((x) => (x - t) / 3600e3)).toEqual([1, 4]);
    expect(timeTicks(t, t, 5)).toEqual([t]);
  });
});
