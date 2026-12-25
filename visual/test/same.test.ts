import { describe, expect, it } from "vitest";
import { sameInput } from "../src/input";
import { find } from "../src/find";
import { missing } from "../src/MoreChart";
import { MORE } from "../src/more";
import { Data, light } from "../src/pen";
import type { Input } from "../src/receive";

const make = (n = 5, v = 1, day = 1): Input => ({ time: { name: "시각", values: Array.from({ length: n }, (_, i) => new Date(2026, 0, day, i)) }, value: { name: "값", values: Array.from({ length: n }, () => v) } });
describe("같은 데이터 알아보기", () => {
  it("새로 만든 같은 데이터는 같다", () => expect(sameInput(make(), make())).toBe(true));
  it("값, 시각, 줄 수, 형식, 구분이 다르면 다르다", () => {
    for (const x of [make(5, 2), make(5, 1, 2), make(6), { ...make(), value: { ...make().value!, format: "0.0" } }, { ...make(), baseline: make().value }, { ...make(), series: [{ name: "가", value: make().value }] }]) expect(sameInput(make(), x)).toBe(false);
  });
  it("구분 하나만 바뀌어도 다르다", () => {
    const g = (v: number): Input => ({ ...make(), group: "지점", series: [{ name: "가", value: make().value }, { name: "나", value: make(5, v).value }] });
    expect(sameInput(g(1), g(1))).toBe(true); expect(sameInput(g(1), g(3))).toBe(false);
  });
});
describe("작은 그림용으로 줄인 데이터", () => {
  const points = Array.from({ length: 50000 }, (_, i) => ({ t: new Date(2026, 0, 1).getTime() + i * 60000, v: 50 + 30 * Math.sin(i / 230) + (i === 31234 ? 400 : 0), b: 78 }));
  const full = new Data({ points, found: find(points, 2, false), hasBase: true, format: String, ko: true, lasting: String }), small = light(full);
  it("훨씬 짧고, 가장 높은 값과 낮은 값이 남는다", () => { expect(small.all.length).toBeLessThan(2500); expect([small.lo, small.hi, small.t0, small.t1]).toEqual([full.lo, full.hi, full.t0, full.t1]); });
  it("벗어난 표시가 제자리에 있다", () => { const hot = new Set(full.all.filter((p) => p.hot).map((p) => p.t)); expect(small.all.every((p) => p.hot === hot.has(p.t))).toBe(true); });
  it("그릴 수 있는 차트가 같다", () => { for (const d of MORE) expect(missing(d.need, small)).toBe(missing(d.need, full)); });
});
