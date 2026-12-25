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
