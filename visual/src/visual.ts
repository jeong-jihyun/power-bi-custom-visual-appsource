import powerbi from "powerbi-visuals-api";
import { createElement } from "react";
import { flushSync } from "react-dom";
import { createRoot, type Root } from "react-dom/client";
import { FormattingSettingsService } from "powerbi-visuals-utils-formattingmodel";
import { valueFormatter } from "powerbi-visuals-utils-formattingutils";
import { App, type Contrast } from "./App";
import { parts, sizes, type Part } from "./groups";
import { groupOf, readInput, sameInput } from "./input";
import { askAccess, type Access } from "./paid";
import { TEXT } from "./text";
import { receive, toTime, type Input, type Received } from "./receive";
import { Settings, tidy } from "./settings";
import { isTheme } from "./themes";
import "./../style/visual.less";

import DataView = powerbi.DataView;
import IVisual = powerbi.extensibility.visual.IVisual;
import IVisualHost = powerbi.extensibility.visual.IVisualHost;
import VisualConstructorOptions = powerbi.extensibility.visual.VisualConstructorOptions;
import VisualUpdateOptions = powerbi.extensibility.visual.VisualUpdateOptions;

/** 파워BI에서 정한 표시 형식을 그대로 쓴다. 형식이 없으면 소수 둘째 자리까지 */
export function makeFormat(format: string | undefined, locale: string): (n: number) => string {
  if (!format) return (n) => n.toLocaleString(locale, { maximumFractionDigits: 2 });
  const f = valueFormatter.create({ format, cultureSelector: locale });
  return (n) => f.format(n);
}

/** 한 번에 3만 줄씩, 모두 이만큼까지 더 받는다. 구분이 있으면 줄 수에 구분 수를 곱해서 센다. */
export const MOST = 150000;

export class Visual implements IVisual {
  private host: IVisualHost;
  private root: Root;
  private menu: powerbi.extensibility.ISelectionManager;
  private service: FormattingSettingsService;
  private settings = new Settings();
  private last?: VisualUpdateOptions;
  private cleared = 0;
  private access: Access = "all";
  /** 마지막으로 계산한 것. 같은 데이터가 다시 오면 그대로 쓴다. */
  private kept?: { input: Input; /** 이어 받으면 같은 묶음이 길어질 수 있어 줄 수도 기억한다 */ rows: number; fixed: number | null; locale: string; data: Received; groups?: Part[]; size?: Map<number, number>; format: (n: number) => string };

  constructor(options?: VisualConstructorOptions) {
    if (!options) throw new Error("options");
    this.host = options.host;
    this.root = createRoot(options.element);
    this.service = new FormattingSettingsService(this.host.createLocalizationManager());
    this.menu = this.host.createSelectionManager();
    // 책갈피나 보고서의 다른 곳에서 선택이 풀리면 화면의 표시도 지운다
    this.menu.registerOnSelectCallback((ids) => { if (!ids.length && this.last) { this.cleared++; this.update(this.last); } });
    void askAccess(this.host.licenseManager).then((a) => { if (a !== this.access) { this.access = a; if (this.last) this.update(this.last); } });
    options.element.addEventListener("contextmenu", (e) => {
      this.menu.showContextMenu({}, { x: e.clientX, y: e.clientY });
      e.preventDefault();
    });
  }

  /** 고른 시간의 데이터로 보고서의 다른 차트를 거른다 */
  private filter(range: { from: number; to: number; group: string | null } | null): void {
    const c = this.last?.dataViews?.[0]?.categorical, cat = c?.categories?.[0];
    if (!range || !cat) { void this.menu.clear(); return; }
    const column = range.group === null ? undefined : c?.values?.find((v) => groupOf(v.source) === range.group);
    const ids = cat.values.flatMap((x, i) => { const t = toTime(x); if (t === null || t < range.from || t > range.to) return []; const b = this.host.createSelectionIdBuilder().withCategory(cat, i); return [(column && c?.values ? b.withSeries(c.values, column) : b).createSelectionId()]; });
    void this.menu.select(ids);
  }

  public update(options: VisualUpdateOptions): void {
    this.last = options;
    this.host.eventService.renderingStarted(options);
    try {
      const dv = options.dataViews?.[0];
      this.settings = tidy(this.service.populateFormattingSettingsModel(Settings, dv as DataView));
      const { baseline, view, color, shape, show } = this.settings, themeId = String(color.theme.value.value), edit = options.viewMode === powerbi.ViewMode.Edit || options.viewMode === powerbi.ViewMode.InFocusEdit;
      const n = baseline.number.value as number | null | undefined;
      const byNumber = baseline.mode.value.value === "number" && typeof n === "number" && Number.isFinite(n);
      const locale = this.host.locale || "en-US", picked = view.lang.value.value;
      const p = this.host.colorPalette as powerbi.extensibility.ISandboxExtendedColorPalette;
      const contrast: Contrast | undefined = p?.isHighContrast ? { fg: p.foreground.value, bg: p.background.value, pick: p.foregroundSelected.value } : undefined;
      const input = readInput(dv), fixed = byNumber ? n : null;
      const rows = input.time?.values.length ?? 0;
      if (!this.kept || this.kept.rows !== rows || this.kept.fixed !== fixed || this.kept.locale !== locale || !sameInput(this.kept.input, input)) {
        const data = receive(input, fixed);
        this.kept = { input, rows, fixed, locale, data, groups: input.series ? parts(input, fixed) : undefined, size: sizes(input.time, input.size), format: makeFormat(data.value?.format, locale) };
      }
      const { data, groups, size, format } = this.kept;
      const got = (input.time?.values.length ?? 0) * Math.max(1, input.series?.length ?? 1), left = !!dv?.metadata?.segment, loading = left && got < MOST && this.host.fetchMoreData(true);
      // 파워BI가 다 그렸는지 알 수 있게 바로 그린다
      flushSync(() => this.root.render(createElement(App, {
        data, contrast, fixed, parts: groups, groupName: input.group, size, cleared: this.cleared,
        onFilter: this.host.hostCapabilities?.allowInteractions === false ? undefined : (r) => this.filter(r),
        width: options.viewport.width, height: options.viewport.height,
        lang: picked === "auto" ? (locale.toLowerCase().startsWith("ko") ? "ko" : "en") : picked as "ko" | "en",
        theme: isTheme(themeId) ? themeId : "base", back: color.back.value.value === "dark" ? "dark" : "light",
        own: color.own.value ? { value: color.value.value.value, base: color.base.value.value, over: color.over.value.value } : undefined,
        scale: (Number(shape.size.value.value) || 100) / 100, thick: Number(shape.line.value.value) || 1, title: view.title.value.trim(),
        show: { hero: show.hero.value, menu: show.menu.value, note: show.note.value, table: show.table.value },
        // 편집하는 사람이 고르면 보고서에 저장한다. 보는 사람이 고른 것은 그 자리에서만 바뀐다.
        onSave: edit ? (object, properties) => this.host.persistProperties({ merge: [{ objectName: object, properties, selector: null as unknown as powerbi.data.Selector }] }) : undefined,
        format,
        min: Number(baseline.min.value.value) || 2, first: String(view.chart.value.value), rise: view.rise.value,
        more: left && !loading, loading, access: this.access, onPaid: () => { void this.host.licenseManager?.notifyFeatureBlocked(TEXT[picked === "auto" ? (locale.toLowerCase().startsWith("ko") ? "ko" : "en") : picked as "ko" | "en"].trialWhy); },
      })));
      this.host.eventService.renderingFinished(options);
    } catch (e) {
      this.host.eventService.renderingFailed(options, String(e));
    }
  }

  public getFormattingModel(): powerbi.visuals.FormattingModel {
    return this.service.buildFormattingModel(this.settings);
  }

  public destroy(): void {
    this.root.unmount();
  }
}
