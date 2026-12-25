import powerbi from "powerbi-visuals-api";
import { createElement } from "react";
import { flushSync } from "react-dom";
import { createRoot, type Root } from "react-dom/client";
import { FormattingSettingsService } from "powerbi-visuals-utils-formattingmodel";
import { valueFormatter } from "powerbi-visuals-utils-formattingutils";
import { App, type Contrast } from "./App";
import { parts, sizes } from "./groups";
import { groupOf, readInput } from "./input";
import { receive, toTime } from "./receive";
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

export class Visual implements IVisual {
  private host: IVisualHost;
  private root: Root;
  private menu: powerbi.extensibility.ISelectionManager;
  private service: FormattingSettingsService;
  private settings = new Settings();
  private last?: VisualUpdateOptions;
  private cleared = 0;

  constructor(options?: VisualConstructorOptions) {
    if (!options) throw new Error("options");
    this.host = options.host;
    this.root = createRoot(options.element);
    this.service = new FormattingSettingsService(this.host.createLocalizationManager());
    this.menu = this.host.createSelectionManager();
    // 책갈피나 보고서의 다른 곳에서 선택이 풀리면 화면의 표시도 지운다
    this.menu.registerOnSelectCallback((ids) => { if (!ids.length && this.last) { this.cleared++; this.update(this.last); } });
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
      const input = readInput(dv), fixed = byNumber ? n : null, data = receive(input, fixed), groups = input.series ? parts(input, fixed) : undefined;
      // 파워BI가 다 그렸는지 알 수 있게 바로 그린다
      flushSync(() => this.root.render(createElement(App, {
        data, contrast, fixed, parts: groups, groupName: input.group, size: sizes(input.time, input.size), cleared: this.cleared,
        onFilter: this.host.hostCapabilities?.allowInteractions === false ? undefined : (r) => this.filter(r),
        width: options.viewport.width, height: options.viewport.height,
        lang: picked === "auto" ? (locale.toLowerCase().startsWith("ko") ? "ko" : "en") : picked as "ko" | "en",
        theme: isTheme(themeId) ? themeId : "base", back: color.back.value.value === "dark" ? "dark" : "light",
        own: color.own.value ? { value: color.value.value.value, base: color.base.value.value, over: color.over.value.value } : undefined,
        scale: (Number(shape.size.value.value) || 100) / 100, thick: Number(shape.line.value.value) || 1, title: view.title.value.trim(),
        show: { hero: show.hero.value, menu: show.menu.value, note: show.note.value, table: show.table.value },
        // 편집하는 사람이 고르면 보고서에 저장한다. 보는 사람이 고른 것은 그 자리에서만 바뀐다.
        onSave: edit ? (object, properties) => this.host.persistProperties({ merge: [{ objectName: object, properties, selector: null as unknown as powerbi.data.Selector }] }) : undefined,
        format: makeFormat(data.value?.format, locale),
        min: Number(baseline.min.value.value) || 2, first: String(view.chart.value.value), rise: view.rise.value,
        more: !!dv?.metadata?.segment,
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
