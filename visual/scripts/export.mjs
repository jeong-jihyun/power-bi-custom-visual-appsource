// 만든 설치 파일과, 그 안에 든 코드를 확인용 페이지로 옮긴다. 페이지는 이 코드를 그대로 실행한다.
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { strFromU8, unzipSync } from "fflate";

const { version, guid, displayName } = JSON.parse(readFileSync("pbiviz.json", "utf8")).visual;
const file = readdirSync("dist").find((f) => f === `${guid}.${version}.pbiviz`);
const bytes = readFileSync(`dist/${file}`), files = unzipSync(bytes);
const inner = JSON.parse(strFromU8(files[Object.keys(files).find((f) => f.endsWith(".pbiviz.json"))]));
const out = "../web/public/visual";
mkdirSync(out, { recursive: true });
writeFileSync(`${out}/signalboard.pbiviz`, bytes);
writeFileSync(`${out}/visual.js`, inner.content.js);
writeFileSync(`${out}/visual.css`, inner.content.css);
writeFileSync(`${out}/info.json`, JSON.stringify({ guid, version, displayName, kb: Math.round(bytes.length / 1024), themes: inner.capabilities.objects.color.properties.theme.type.enumeration.map((x) => [x.value, inner.stringResources["ko-KR"][x.displayNameKey]]), charts: inner.capabilities.objects.view.properties.chart.type.enumeration.map((x) => [x.value, inner.stringResources["ko-KR"][x.displayNameKey]]), strings: inner.stringResources, capabilities: inner.capabilities }));
console.log(`${file} ${Math.round(bytes.length / 1024)}KB`);
