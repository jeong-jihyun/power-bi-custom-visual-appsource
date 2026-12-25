import { describe, expect, it } from "vitest";
import { thin, ticks, timeLabel, timeTicks } from "../src/draw";
import { receive, toTime } from "../src/receive";

const T = new Date(2026, 11, 25, 9, 0).getTime(), at = (n: number[]) => n.map((i) => new Date(T + i * 300000));
const col = (values: readonly unknown[], name = "x") => ({ name, values });
const six = [0, 1, 2, 3, 4, 5];

describe("receive", () => {
  it("세 칸의 항목을 시각별로 묶는다", () => {
    const r = receive({ time: col(at(six)), value: col([1, 2, 3, 4, 5, 6]), baseline: col([9, 9, 9, 9, 9, 9]) });
    expect(r).toMatchObject({ status: "ready", count: 6, baselineFrom: "field" });
    expect(r.points[2]).toEqual({ t: T + 600000, v: 3, b: 9 });
  });
  it("기준값이 없으면 만들지 않는다", () => {
    const r = receive({ time: col(at(six)), value: col(six) });
    expect(r.baselineFrom).toBe("none");
    expect(r.points.every((p) => p.b === null)).toBe(true);
  });
  it("숫자로 정하기를 고르면 0도 기준으로 쓴다", () => {
    const r = receive({ time: col(at(six)), value: col(six), baseline: col(six) }, 0);
    expect(r).toMatchObject({ baselineFrom: "number", baseline: undefined });
    expect(r.points[3].b).toBe(0);
  });
  it("뒤섞인 시간, 겹친 시각, 빈 값, 음수를 다루고 원본은 그대로 둔다", () => {
    const time = [...at([3, 0, 1, 2, 4, 5, 5]), null], v = [3, 0, null, NaN, Infinity, 50, -5, 1], before = JSON.stringify([time, v]);
    const r = receive({ time: col(time), value: col(v) });
    expect(r.points.map((p) => p.v)).toEqual([0, null, null, 3, null, -5]);
    expect(r.fixed).toEqual({ sorted: true, duplicated: 1, empty: 3, noTime: 1 });
    expect(r.status).toBe("few");
    expect(JSON.stringify([time, v])).toBe(before);
  });
  it("쓸 수 없는 데이터는 이유를 구분한다", () => {
    const s = (i: Parameters<typeof receive>[0]) => receive(i).status;
    expect(s({})).toBe("empty");
    expect(s({ value: col(six) })).toBe("need-time");
    expect(s({ time: col(at(six)) })).toBe("need-value");
    expect(s({ time: col([]), value: col([]) })).toBe("no-data");
    expect(s({ time: col([2024, 2025, 2026]), value: col([1, 2, 3]) })).toBe("bad-time");
    expect(s({ time: col(["1월", "2월"]), value: col([1, 2]) })).toBe("bad-time");
    expect(s({ time: col(at(six)), value: col(["a", "b", null, "", "c", "d"]) })).toBe("no-value");
    expect(s({ time: col(at([0, 1, 2])), value: col([1, 2, 3]) })).toBe("few");
  });
  it("글자로 된 시각을 읽고 없는 날짜는 거른다", () => {
    expect(toTime("2026-12-25 09:00")).toBe(T);
    expect(toTime("2026/12/25 9:00:00")).toBe(T);
    expect(toTime("2026. 12. 25.")).toBe(new Date(2026, 11, 25).getTime());
    expect(toTime(new Date(T).toISOString())).toBe(T);
    expect(new Date(toTime("14:05")!).getHours()).toBe(14);
    for (const x of ["2026-02-30", "25:00", "2026", "", null, 2026, new Date(NaN)]) expect(toTime(x)).toBeNull();
  });
  it("3만 개를 1초 안에 정리한다", () => {
    const n = Array.from({ length: 30000 }, (_, i) => i), s = performance.now();
    expect(receive({ time: col(at(n)), value: col(n) }).count).toBe(30000);
    expect(performance.now() - s).toBeLessThan(1000);
  });
});
describe("그리기", () => {
  it("줄여 그려도 튀는 값과 빈 자리가 남는다", () => {
    const p = Array.from({ length: 30000 }, (_, i) => ({ t: i * 1000, v: i === 12345 ? 999 : i === 20000 ? null : i === 7777 ? -50 : 10, b: null }));
    const r = thin(p, 600);
    expect(r.length).toBeLessThan(3100);
    expect(r.some((x) => x.v === 999) && r.some((x) => x.v === -50) && r.some((x) => x.v === null)).toBe(true);
    expect(r.every((x, i) => !i || x.t > r[i - 1].t)).toBe(true);
  });
  it("시간 눈금은 정각에 놓이고 날짜는 자정에 맞춘다", () => {
    expect(timeTicks(T + 7 * 60000, T + 6 * 3600000, 7).every((t) => new Date(t).getMinutes() === 0)).toBe(true);
    const year = timeTicks(new Date(2026, 0, 3).getTime(), new Date(2026, 11, 20).getTime(), 8);
    expect(year.length).toBeLessThanOrEqual(9);
    expect(year.every((t) => new Date(t).getHours() === 0)).toBe(true);
    expect(timeTicks(T, T, 5)).toEqual([T]);
  });
  it("기간에 맞춰 시각, 날짜, 연도를 적는다", () => {
    expect(timeLabel(T, T + 3600000).full(T)).toBe("09:00");
    expect(timeLabel(T, T + 48 * 3600000).full(T)).toBe("12-25 09:00");
    expect(timeLabel(T, T + 400 * 864e5).full(T)).toBe("2026-12-25 09:00");
    expect(ticks(0, 720)).toEqual([0, 200, 400, 600, 800]);
  });
});
