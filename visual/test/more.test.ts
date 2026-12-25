import { describe, expect, it } from "vitest";
import { KINDS } from "../src/Chart";
import { find } from "../src/find";
import { DEF, MORE } from "../src/more";
import { missing } from "../src/MoreChart";
import { Data, Pen } from "../src/pen";
import type { Point } from "../src/receive";
import caps from "../capabilities.json";
import ko from "../stringResources/ko-KR/resources.resjson?raw";
import en from "../stringResources/en-US/resources.resjson?raw";

const M = 6e4, H = 36e5, D = 864e5, t0 = new Date(2026, 10, 2, 9).getTime();
const make = (n: number, step: number, v: (i: number) => number | null, b: (i: number) => number | null = () => 310, from = t0): Point[] => Array.from({ length: n }, (_, i) => ({ t: from + i * step, v: v(i), b: b(i) }));
const wave = (i: number) => 250 + Math.sin(i / 7) * 60 + Math.sin(i * 1.7) * 20 + (i % 41 > 36 ? 200 : 0);
const SETS: Record<string, Point[]> = {
  "하루 5분마다": make(79, 5 * M, wave), "한 달 한 시간마다": make(720, H, wave), "1년 하루마다": make(365, D, wave), "10년 한 달마다": make(120, 30.4 * D, wave), "3만 개": make(30000, 15 * M, wave),
  "기준 없음": make(79, 5 * M, wave, () => null), "5개뿐": make(5, M, wave), "모두 같은 값": make(50, 5 * M, () => 7), "모두 0": make(50, 5 * M, () => 0, () => 0), "음수": make(300, H, (i) => -wave(i), () => -200), "섞인 부호": make(300, H, (i) => wave(i) - 260, () => 40),
  "아주 큰 수": make(200, H, (i) => wave(i) * 1e9, () => 310e9), "아주 작은 수": make(200, H, (i) => wave(i) / 1e6, () => 310e-6), "빈 값 섞임": make(200, H, (i) => (i % 5 ? wave(i) : null), (i) => (i % 9 ? 310 : null)), "모두 벗어남": make(60, 5 * M, () => 500), "띄엄띄엄": [...make(20, M, wave), ...make(20, H, wave, () => 310, t0 + 40 * D)], "날짜 없는 시각": make(79, 5 * M, wave, () => 310, new Date(1899, 11, 30, 9).getTime()), "1초마다": make(300, 1000, wave),
};
const split = (points: Point[], n: number) => Array.from({ length: n }, (_, k) => { const p = points.filter((_, i) => i % 7 !== k % 7 || points.length < 60).map((q) => ({ ...q, v: q.v === null ? null : q.v * (1 + k * 0.4) })); return { name: k % 2 ? `지점 ${k + 1}` : `아주 긴 이름의 지점 ${k + 1}`, points: p, found: find(p, 2), size: k % 3 ? undefined : new Map(p.map((q, i) => [q.t, 3 + (i % 5)])) }; });
const data = (points: Point[], lang = true, groups = 0) => new Data({ points, found: find(points, 2), size: groups === 3 ? new Map(points.map((p, i) => [p.t, i % 9])) : undefined, parts: groups ? split(points, groups) : undefined, hasBase: points.some((p) => p.b !== null), format: (n) => n.toLocaleString("ko-KR", { maximumFractionDigits: 6 }) + " ms", ko: lang, lasting: (ms) => Math.round(ms / M) + "분" });

describe("추가 차트", () => {
  it("모두 112종이고 이름이 겹치지 않는다", () => {
    expect(KINDS.length + MORE.length).toBe(112);
    expect(DEF.size).toBe(MORE.length);
    for (const l of ["ko", "en"] as const) expect(new Set(MORE.map((d) => d[l][0])).size).toBe(MORE.length);
  });
  it("서식 창 목록과 이름이 코드와 같다 (다르면 npm run names)", () => {
    const list = caps.objects.view.properties.chart.type.enumeration.map((x) => x.value);
    expect(list).toEqual([...KINDS, ...MORE.map((d) => d.id)]);
    for (const d of MORE) { expect(JSON.parse(ko)["C_" + d.id]).toBe(d.ko[0]); expect(JSON.parse(en)["C_" + d.id]).toBe(d.en[0]); }
  });
  for (const [name, points] of Object.entries(SETS)) it(`${name}: 모든 차트가 깨지지 않는다`, () => {
    const slow: string[] = [];
    for (const [groups, d] of [[0, data(points)], [3, data(points, true, 3)], [9, data(points, false, 9)]] as const) for (const m of MORE) {
      if (groups && !["cmp", "rel"].includes(m.group)) continue;
      if (missing(m.need, d)) continue;
      for (const [w, h, mini] of [[320, 240, false], [700, 330, false], [230, 90, false], [96, 56, true]] as const) {
        const pen = new Pen(d, w, h, mini), at = performance.now(); m.draw(pen);
        let ms = performance.now() - at; for (let again = 0; ms > 400 && again < 2; again++) { const from = performance.now(); m.draw(new Pen(d, w, h, mini)); ms = performance.now() - from; } // 시험 컴퓨터가 잠깐 멈춘 것은 다시 잰다
        if (ms > 400) slow.push(`${m.id} ${Math.round(ms)}ms`);
        const text = JSON.stringify([pen.nodes, pen.tips.slice(0, 50)]);
        expect(/NaN|Infinity|undefined/.test(text) || pen.nodes.some((q) => [q.x, q.y].some((v) => v !== undefined && !Number.isFinite(v))) || pen.tips.some((q) => !Number.isFinite(q.x + q.y)), `${m.id} ${w} ${text.match(/.{0,80}(NaN|Infinity|undefined).{0,20}/)?.[0]}`).toBe(false);
        expect(pen.nodes.length, `${m.id} ${w} 빈 그림`).toBeGreaterThan(0);
        // 그림이 화면을 크게 벗어나지 않는다
        for (const q of pen.nodes) for (const z of (q.d ?? "").matchAll(/[ML](-?[\d.]+),(-?[\d.]+)/g)) expect(+z[1] > -12 && +z[1] < w + 12 && +z[2] > -12 && +z[2] < h + 12, `${m.id} ${w}x${h} (${z[1]}, ${z[2]})`).toBe(true);
      }
    }
    expect(slow).toEqual([]);
  }, 40000);
  it("구분 데이터: 많으면 5개와 기타로 묶고 합은 그대로다", () => {
    const d = data(SETS["하루 5분마다"], true, 9);
    expect(d.groups.length).toBe(6); expect(d.groups[5].name).toBe("기타 4개"); expect(d.each.length).toBe(6);
    const s = d.gslots(8); d.groups.forEach((g, k) => expect(s.reduce((a, q) => a + q.w[k], 0)).toBeCloseTo(g.total, 4));
  });
  it("구분이나 크기가 없으면 까닭을 알린다", () => { const d = data(SETS["하루 5분마다"]); expect([...new Set(MORE.filter((m) => m.group === "cmp" || m.id === "bubble").map((m) => missing(m.need, d)))].sort()).toEqual(["g", "s"]); const minus = data(SETS["음수"], true, 3).i; expect(missing("p", new Data({ ...minus, parts: minus.parts!.map((p) => ({ ...p, size: undefined })) }))).toBe("n"); });
  it("받은 데이터를 바꾸지 않는다", () => { const p = SETS["하루 5분마다"], was = JSON.stringify(p), d = data(p); for (const m of MORE) if (!missing(m.need, d)) m.draw(new Pen(d, 400, 300)); expect(JSON.stringify(p)).toBe(was); });
  it("되풀이 단위를 데이터 간격에 맞게 고른다", () => { expect([79, 720, 365, 120].map((_, i) => data(Object.values(SETS)[i]).cycle?.unit)).toEqual(["h", "d", "w", "y"]); expect(data(SETS["5개뿐"]).cycle).toBeNull(); });
});
