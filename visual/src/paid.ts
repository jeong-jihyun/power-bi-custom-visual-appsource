import type powerbi from "powerbi-visuals-api";
import { CHART_IDS } from "./names";
import { THEME_IDS } from "./themes";

/** 2026-12-26 처음 공개할 때 무료로 준 차트와 테마. 규정상 한 번 무료로 준 것은 나중에 유료로 바꿀 수 없으므로, 여기서 빼지 않는다. */
export const FREE = new Set<string>([...CHART_IDS, ...THEME_IDS]);
/** 유료 기능. 지금은 하나도 없다. 앞으로 새로 만든 것만 넣는다. 예: "chart:이름" */
export const PAID: ReadonlySet<string> = new Set<string>([]);

/** all: 다 쓸 수 있음, trial: 유료 기능에 '미리보기' 표시를 넣음 */
export type Access = "all" | "trial";
type Info = powerbi.extensibility.visual.LicenseInfoResult;
const ACTIVE = 1, WARNING = 2; // powerbi.ServicePlanState. 설치 파일 안에서는 숫자로 온다

/** 구독이 있는지 본다. 확인할 수 없는 곳(오프라인, 웹에 게시, 내보내기)에서는 이미 산 사람이 막히지 않도록 표시를 넣지 않는다. */
export function accessOf(info: Pick<Info, "plans" | "isLicenseInfoAvailable" | "isLicenseUnsupportedEnv"> | null): Access {
  if (!info || !info.isLicenseInfoAvailable || info.isLicenseUnsupportedEnv) return "all";
  return info.plans?.some((p) => (p.state as number) === ACTIVE || (p.state as number) === WARNING) ? "all" : "trial";
}
/** 구독 정보를 한 번만 묻는다. 유료 기능이 없으면 묻지도 않는다. */
export async function askAccess(manager: Pick<powerbi.extensibility.IVisualLicenseManager, "getAvailableServicePlans"> | undefined, paid = PAID): Promise<Access> {
  if (!paid.size || !manager) return "all";
  try { return accessOf(await manager.getAvailableServicePlans()); } catch { return "all"; }
}
/** 지금 보는 차트와 테마에 '미리보기' 표시를 넣을지 */
export const marked = (access: Access, using: string[], paid = PAID): boolean => access === "trial" && using.some((id) => paid.has(id));
