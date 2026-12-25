// 차트를 더하거나 이름을 바꾸면 실행한다: npm run names
// more.ts와 text.ts의 이름을 파워BI 서식 창(capabilities.json, stringResources)에 옮긴다.
import { readFileSync, writeFileSync } from "node:fs";
import { createServer } from "vite";
const vite = await createServer({ server: { middlewareMode: true }, appType: "custom", logLevel: "error" });
const { MORE } = await vite.ssrLoadModule("/src/more.ts"), { TEXT } = await vite.ssrLoadModule("/src/text.ts");
const { THEMES } = await vite.ssrLoadModule("/src/themes.ts");
await vite.close();
const all = [...Object.keys(TEXT.ko.kinds).map((id) => ({ id, ko: TEXT.ko.kinds[id], en: TEXT.en.kinds[id] })), ...MORE];
const edit = (file, fn) => { const j = JSON.parse(readFileSync(file, "utf8")); fn(j); writeFileSync(file, JSON.stringify(j, null, 2) + "\n"); };
edit("capabilities.json", (j) => { j.objects.view.properties.chart.type.enumeration = all.map((d) => ({ value: d.id, displayName: d.en[0], displayNameKey: "C_" + d.id })); j.objects.color.properties.theme.type.enumeration = Object.entries(THEMES).map(([value, t]) => ({ value, displayName: t.en, displayNameKey: "T_" + value })); });
for (const [dir, lang] of [["ko-KR", "ko"], ["en-US", "en"]]) edit(`stringResources/${dir}/resources.resjson`, (j) => { for (const k of Object.keys(j)) if (/^[CT]_/.test(k)) delete j[k]; for (const [k, t] of Object.entries(THEMES)) j["T_" + k] = t[lang]; for (const d of all) j["C_" + d.id] = d[lang][0]; });
console.log(all.length + "종");
