import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { App, type AppProps } from "../src/App";
import { axisFormat, textW } from "../src/draw";
import { CHART_IDS } from "../src/names";
import { accessOf, askAccess, FREE, marked, PAID } from "../src/paid";
import { receive } from "../src/receive";
import { THEME_IDS } from "../src/themes";

const info = (states: number[] | undefined, ok = true, off = false) => ({ plans: states?.map((state) => ({ spIdentifier: "a", state })) as never, isLicenseInfoAvailable: ok, isLicenseUnsupportedEnv: off });
describe("유료 준비", () => {
  it("처음 공개한 차트 112종과 테마 7종은 유료가 아니다", () => {
    expect(CHART_IDS.length).toBe(112); expect(FREE.size).toBe(119);
    for (const id of CHART_IDS) expect(PAID.has(`chart:${id}`)).toBe(false);
    for (const id of THEME_IDS) expect(PAID.has(`theme:${id}`)).toBe(false);
  });
  it("쓸 수 있는 구독은 정상과 결제 유예뿐이다", () => expect([0, 1, 2, 3, 4].map((s) => accessOf(info([s])))).toEqual(["trial", "all", "all", "trial", "trial"]));
  it("여러 개 중 하나라도 쓸 수 있으면 된다", () => { expect(accessOf(info([0, 3, 1]))).toBe("all"); expect(accessOf(info([]))).toBe("trial"); expect(accessOf(info(undefined))).toBe("trial"); });
  it("확인할 수 없는 곳에서는 막지 않는다", () => { expect(accessOf(null)).toBe("all"); expect(accessOf(info([], false))).toBe("all"); expect(accessOf(info([], true, true))).toBe("all"); });
  it("유료 기능이 없으면 묻지 않고, 있으면 한 번 묻고, 실패하면 막지 않는다", async () => {
    const ask = vi.fn(async () => info([]) as never), some = new Set(["chart:heat"]);
    expect(await askAccess({ getAvailableServicePlans: ask as never })).toBe("all"); expect(ask).not.toHaveBeenCalled();
    expect(await askAccess({ getAvailableServicePlans: ask as never }, some)).toBe("trial"); expect(ask).toHaveBeenCalledTimes(1);
    expect(await askAccess({ getAvailableServicePlans: (async () => { throw new Error("offline"); }) as never }, some)).toBe("all"); expect(await askAccess(undefined, some)).toBe("all");
  });
  const data = receive({ time: { name: "시각", values: Array.from({ length: 60 }, (_, i) => new Date(2026, 0, 1, 9, i * 5)) }, value: { name: "값", values: Array.from({ length: 60 }, (_, i) => 100 + (i % 20)) }, baseline: { name: "기준", values: Array(60).fill(112) } }, null);
  const show = (more: Partial<AppProps>) => renderToStaticMarkup(createElement(App, { data, width: 390, height: 900, lang: "ko", theme: "base", back: "light", scale: 1, thick: 1, title: "", show: { hero: true, menu: true, note: true, table: true }, format: String, min: 2, first: "bar", rise: true, ...more } as AppProps));
  it("구독이 없어도 지금 기능에는 표시가 없고, 유료로 정한 차트에만 표시가 붙는다", () => {
    expect(show({ access: "trial" })).not.toContain("미리보기");
    expect(show({ access: "trial", paid: new Set(["chart:bar"]) })).toContain("미리보기");
    expect(show({ access: "all", paid: new Set(["chart:bar"]) })).not.toContain("미리보기");
    expect(show({ access: "trial", paid: new Set(["chart:line"]) })).not.toContain("미리보기");
    expect(marked("trial", ["theme:sea"], new Set(["theme:sea"]))).toBe(true);
  });
});
describe("긴 숫자의 세로축", () => {
  const f = (n: number) => n.toLocaleString("ko-KR");
  it("짧은 숫자는 그대로 둔다", () => expect(axisFormat(f, [0, 250, 500], "ko-KR")(250)).toBe("250"));
  it("열여섯 자리는 줄이고 단위 기호는 남긴다", () => { const v = [8e14, 1e15, 1.2e15, 1.4e15, 1.6e15], a = axisFormat((n) => "₩" + f(n) + "원", v, "ko-KR"); expect(a(1.6e15)).toBe("₩1600조원"); expect(Math.max(...v.map((x) => textW(a(x), 12)))).toBeLessThan(86); });
  it("줄이면 서로 같아지는 눈금은 줄이지 않는다", () => { const v = [1e15, 1e15 + 1e3, 1e15 + 2e3]; expect(axisFormat(f, v, "ko-KR")(v[1])).toBe(f(v[1])); });
});
