import type powerbi from "powerbi-visuals-api";
import type { Column, Input } from "./receive";

/** 구분의 이름. 비어 있으면 줄표로 보여 준다. */
export const groupOf = (s: powerbi.DataViewMetadataColumn): string => { const g = s.groupName; return g === null || g === undefined || g === "" ? "–" : g instanceof Date ? g.toLocaleDateString() : String(g); };
/** 파워BI가 건네준 묶음에서 칸마다의 항목을 꺼낸다 */
export function readInput(dv?: powerbi.DataView): Input {
  const cat = dv?.categorical?.categories?.[0], input: Input = {};
  const col = (source: powerbi.DataViewMetadataColumn, values: readonly unknown[]): Column => ({ name: source.displayName, values, format: source.format });
  if (cat) input.time = col(cat.source, cat.values);
  const values = dv?.categorical?.values, by = new Map<string, NonNullable<Input["series"]>[number]>();
  for (const v of values ?? []) {
    let to: Pick<Input, "value" | "baseline" | "size"> = input;
    if (values?.source) { // 구분 칸에 항목이 있으면 구분마다 따로 온다
      const name = groupOf(v.source);
      if (!by.has(name)) by.set(name, { name });
      to = by.get(name)!;
    }
    if (v.source.roles?.value) to.value = col(v.source, v.values);
    if (v.source.roles?.baseline) to.baseline = col(v.source, v.values);
    if (v.source.roles?.size) to.size = col(v.source, v.values);
  }
  if (by.size) { input.group = values!.source!.displayName; input.series = [...by.values()]; const one = input.series.find((x) => x.value); input.value = one?.value; input.baseline = one?.baseline; }
  return input;
}

const eq = (a?: Column, b?: Column): boolean => {
  if (!a || !b || a.values === b.values) return a?.name === b?.name && a?.format === b?.format && a?.values === b?.values;
  if (a.name !== b.name || a.format !== b.format || a.values.length !== b.values.length) return false;
  for (let i = 0; i < a.values.length; i++) { const x = a.values[i], y = b.values[i]; if (x !== y && !(x instanceof Date && y instanceof Date && x.getTime() === y.getTime())) return false; }
  return true;
};
/** 두 번 받은 데이터가 같은지. 크기나 서식만 바꿔도 파워BI는 같은 데이터를 다시 건네준다. */
export function sameInput(a: Input, b: Input): boolean {
  const one = (x: Pick<Input, "value" | "baseline" | "size">, y: Pick<Input, "value" | "baseline" | "size">) => eq(x.value, y.value) && eq(x.baseline, y.baseline) && eq(x.size, y.size);
  if (a.group !== b.group || a.series?.length !== b.series?.length || !eq(a.time, b.time)) return false;
  return a.series ? a.series.every((s, i) => s.name === b.series![i].name && one(s, b.series![i])) : one(a, b);
}
