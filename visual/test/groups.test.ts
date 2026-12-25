import { describe, expect, it } from "vitest";
import { seats } from "../src/compare";
import { merge, parts } from "../src/groups";
import type { Input } from "../src/receive";
import { readInput } from "../src/input";

const at = (m: number) => new Date(2026, 0, 1, 9, m), time = { name: "시각", values: [0, 5, 10, 15, 20, 25].map(at) };
const input: Input = { time, group: "지점", series: [
  { name: "강남", value: { name: "값", values: [1, 2, 3, 4, 5, null] }, baseline: { name: "기준", values: [3, 3, 3, 3, 3, null] }, size: { name: "건수", values: [10, 10, 10, 10, 10, null] } },
  { name: "부산", value: { name: "값", values: [10, null, 30, 40, 50, 60] }, baseline: { name: "기준", values: [30, 30, 30, 30, 30, 30] }, size: { name: "건수", values: [1, 1, 1, 1, 1, 1] } },
] };
describe("구분", () => {
  it("그 구분에 없는 시각은 빼고, 값만 빈 줄은 빈 값으로 남긴다", () => { const [a, b] = parts(input, null); expect(a.data.points.length).toBe(5); expect(a.data.fixed.empty).toBe(0); expect(b.data.points.length).toBe(6); expect(b.data.fixed.empty).toBe(1); expect(a.size?.size).toBe(5); });
  it("합계와 평균은 같은 시각끼리, 값이 있는 구분만으로 낸다", () => {
    const p = parts(input, null), s = merge(p, "sum", null), m = merge(p, "avg", null);
    expect(s.data.points.map((q) => [q.v, q.b])).toEqual([[11, 33], [2, 3], [33, 33], [44, 33], [55, 33], [60, 30]]);
    expect(m.data.points.map((q) => q.v)).toEqual([5.5, 2, 16.5, 22, 27.5, 60]); expect(s.size?.get(+at(0))).toBe(11);
  });
  it("숫자로 정한 기준은 합쳐도 그대로 쓴다", () => { const s = merge(parts(input, 20), "sum", 20); expect(s.data.points.every((q) => q.b === 20)).toBe(true); });
  it("자리를 비율대로 나누고 합이 맞는다", () => { expect(seats([50, 30, 20], 60)).toEqual([30, 18, 12]); expect(seats([1, 1, 1], 40).reduce((a, b) => a + b)).toBe(40); });
  it("파워BI가 구분마다 나눠 준 묶음을 읽는다", () => {
    const col = (role: string, g: unknown) => ({ source: { displayName: role, roles: { [role]: true }, groupName: g }, values: [1] });
    const values = Object.assign([col("value", "가"), col("baseline", "가"), col("value", null)], { source: { displayName: "지점" } });
    const r = readInput({ categorical: { categories: [{ source: { displayName: "시각" }, values: [at(0)] }], values } } as never);
    expect(r.group).toBe("지점"); expect(r.series?.map((s) => [s.name, !!s.value, !!s.baseline])).toEqual([["가", true, true], ["–", true, false]]);
    expect(readInput({ categorical: { categories: [{ source: { displayName: "시각" }, values: [at(0)] }], values: [col("value", undefined), col("size", undefined)] } } as never)).toMatchObject({ value: { name: "value" }, size: { name: "size" } });
  });
});
