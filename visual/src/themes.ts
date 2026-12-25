// 승인된 시안의 색 테마 7종. [측정값, 기준값, 벗어난 값, 바탕, 뒤 바탕], hues는 구분별 비교에 쓰는 여섯 색
type Five = [string, string, string, string, string];
export interface Theme { ko: string; en: string; light: Five; dark: Five; hues: { light: string[]; dark: string[] } }
const H = { light: ["#0f6cbd", "#df7338", "#8250c4", "#5aa7ea", "#ad7a1e", "#c2417c"], dark: ["#3b7dd8", "#d9753c", "#8a60cc", "#5ba3e4", "#b07f30", "#c9588a"] };
const OKABE = ["#0072b2", "#e69f00", "#009e73", "#cc79a7", "#56b4e9", "#d55e00"];
export const THEMES = {
  base: { ko: "기본", en: "Default", light: ["#0f6cbd", "#b85414", "#b3261e", "#ffffff", "#f8fafd"], dark: ["#5ba3e4", "#e08a50", "#ff99a4", "#2f333b", "#262a31"], hues: H },
  lav: { ko: "라벤더", en: "Lavender", light: ["#6556c4", "#a85800", "#c4162a", "#ffffff", "#f1f0fa"], dark: ["#a79bff", "#ffb58a", "#ff7383", "#20243a", "#171a2b"], hues: { light: ["#6556c4", "#d9772f", "#2a8c6a", "#a79bee", "#ad7a1e", "#c2417c"], dark: ["#8b7df0", "#d9753c", "#2f9a76", "#9888e8", "#b07f30", "#c9588a"] } },
  sea: { ko: "바다", en: "Ocean", light: ["#0073a8", "#8a6100", "#b8155f", "#ffffff", "#eaf3f9"], dark: ["#5cc8ff", "#ffd166", "#ff7ab0", "#14202e", "#0d1620"], hues: { light: ["#0073a8", "#e07b39", "#138a72", "#4fb0dc", "#a87a12", "#b8155f"], dark: ["#1f8fc9", "#d9753c", "#1a9270", "#50aee2", "#b8892a", "#d0568f"] } },
  sand: { ko: "모래", en: "Sand", light: ["#8a5a1c", "#5f5b6e", "#b3231a", "#fffdf9", "#f5efe6"], dark: ["#f0cfa0", "#b9b6c9", "#ff6f61", "#26211d", "#1b1715"], hues: { light: ["#8f5a00", "#2a7fbf", "#cf6f28", "#7560c8", "#4f8f2f", "#b03f78"], dark: ["#b07a20", "#3b88c4", "#d9743c", "#8370d0", "#5a9a3a", "#c0558a"] } },
  cvd: { ko: "색약 배려", en: "Color-blind friendly", light: ["#0072b2", "#55555f", "#b84a00", "#ffffff", "#f4f5f5"], dark: ["#56b4e9", "#d8d8e0", "#f5a623", "#181b1f", "#111217"], hues: { light: OKABE, dark: OKABE } },
  high: { ko: "고대비", en: "High contrast", light: ["#000000", "#7a4a00", "#b00000", "#ffffff", "#ffffff"], dark: ["#ffffff", "#ffd400", "#ff6b6b", "#000000", "#000000"], hues: { light: ["#000000", "#c04a00", "#0050b0", "#7a7a7a", "#6a1b9a", "#00704a"], dark: ["#ffffff", "#ffa040", "#58a6ff", "#8c8c8c", "#d08cff", "#3ddc97"] } },
  mono: { ko: "흑백 인쇄", en: "Black and white print", light: ["#5a5a62", "#77777f", "#000000", "#ffffff", "#f4f5f5"], dark: ["#c9c9d2", "#8f8f9b", "#ffffff", "#181b1f", "#111217"], hues: { light: ["#2b2b30", "#a8a8b0", "#5a5a62", "#cfcfd6", "#7d7d86", "#e6e6ea"], dark: ["#f0f0f4", "#6a6a74", "#b8b8c2", "#4a4a54", "#90909a", "#33333b"] } },
} satisfies Record<string, Theme>;
export type ThemeId = keyof typeof THEMES;
export const THEME_IDS = Object.keys(THEMES) as ThemeId[];
export const isTheme = (x: string): x is ThemeId => x in THEMES;

/** 화면에 쓸 색. 직접 고른 색이 있으면 그것이 먼저다. */
export function colors(id: ThemeId, bg: "light" | "dark", own?: { value?: string; base?: string; over?: string }): Record<string, string> {
  const t: Theme = THEMES[id], [a, b, c, p, back] = t[bg];
  const out: Record<string, string> = { "--blue": own?.value || a, "--org": own?.base || b, "--red": own?.over || c, "--p": p, "--c": back };
  // 고대비와 흑백 인쇄는 단추와 안내 상자에도 다른 색을 쓰지 않는다
  if (id === "high" || id === "mono") Object.assign(out, bg === "light" ? { "--act": "#1b1b1b", "--onact": "#ffffff", "--as": "#ececec", "--warn": "#f1f1f1" } : { "--act": "#ffffff", "--onact": "#000000", "--as": "#3a3a40", "--warn": "#26262b" });
  t.hues[bg].forEach((h, i) => { out[`--h${i + 1}`] = h; });
  return out;
}
