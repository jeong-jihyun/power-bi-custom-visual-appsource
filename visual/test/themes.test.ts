import { describe, expect, it } from "vitest";
import caps from "../capabilities.json";
import ko from "../stringResources/ko-KR/resources.resjson?raw";
import en from "../stringResources/en-US/resources.resjson?raw";
import { colors, THEME_IDS, THEMES } from "../src/themes";
import { Settings, tidy } from "../src/settings";

const lum = (h: string) => { const [r, g, b] = [1, 3, 5].map((i) => { const c = parseInt(h.slice(i, i + 2), 16) / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
const ratio = (a: string, b: string) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
describe("색 테마", () => {
  it("승인된 7종이다", () => expect(THEME_IDS).toEqual(["base", "lav", "sea", "sand", "cvd", "high", "mono"]));
  for (const id of THEME_IDS) for (const bg of ["light", "dark"] as const) it(`${THEMES[id].ko} ${bg}: 바탕 위에서 잘 보인다`, () => {
    const [a, b, c, p] = THEMES[id][bg]; for (const x of [a, b, c]) expect(ratio(x, p)).toBeGreaterThanOrEqual(4.3);
    expect(new Set(THEMES[id].hues[bg]).size).toBe(6);
  });
  it("직접 고른 색이 먼저고, 비워 두면 테마 색을 쓴다", () => { const c = colors("sea", "light", { value: "#123456", base: "" }); expect(c["--blue"]).toBe("#123456"); expect(c["--org"]).toBe("#8a6100"); });
});
describe("서식 창", () => {
  it("칸 이름과 속성이 capabilities와 같고 이름표가 두 언어에 모두 있다", () => {
    const s = tidy(new Settings()), names = [JSON.parse(ko), JSON.parse(en)];
    for (const card of s.cards) {
      const o = (caps.objects as Record<string, { properties: object }>)[card.name]; expect(o, card.name).toBeDefined();
      expect(card.slices.map((x) => (x as { name: string }).name).sort()).toEqual(Object.keys(o.properties).sort());
      for (const x of [card, ...card.slices] as { displayNameKey?: string }[]) for (const n of names) expect(n[x.displayNameKey!], x.displayNameKey).toBeTruthy();
    }
    expect(Object.keys(caps.objects)).toEqual(s.cards.map((c) => c.name));
  });
  it("색을 직접 고를 때만 색 칸이 나온다", () => { const s = new Settings(); expect(tidy(s).color.over.visible).toBe(false); s.color.own.value = true; expect(tidy(s).color.over.visible).toBe(true); });
});
