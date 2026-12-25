import { KINDS } from "./Chart";
import { MORE } from "./more";
/** 차트 112종의 이름표 */
export const CHART_IDS: string[] = [...KINDS, ...MORE.map((d) => d.id)];
