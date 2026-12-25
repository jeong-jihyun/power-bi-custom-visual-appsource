import powerbi from "powerbi-visuals-api";
import { createElement } from "react";
import { flushSync } from "react-dom";
import { createRoot, type Root } from "react-dom/client";
import { FormattingSettingsService } from "powerbi-visuals-utils-formattingmodel";
import { valueFormatter } from "powerbi-visuals-utils-formattingutils";
import { App, type Contrast } from "./App";
import type { Kind } from "./Chart";
import { receive, type Column, type Input } from "./receive";
import { Settings, tidy } from "./settings";
import "./../style/visual.less";

import DataView = powerbi.DataView;
import IVisual = powerbi.extensibility.visual.IVisual;
import IVisualHost = powerbi.extensibility.visual.IVisualHost;
import VisualConstructorOptions = powerbi.extensibility.visual.VisualConstructorOptions;
import VisualUpdateOptions = powerbi.extensibility.visual.VisualUpdateOptions;

/** 파워BI가 건네준 묶음에서 세 칸의 항목을 꺼낸다 */
export function readInput(dv?: DataView): Input {
  const cat = dv?.categorical?.categories?.[0], input: Input = {};
  const col = (source: powerbi.DataViewMetadataColumn, values: readonly unknown[]): Column => ({ name: source.displayName, values, format: source.format });
  if (cat) input.time = col(cat.source, cat.values);
  for (const v of dv?.categorical?.values ?? []) {
    if (v.source.roles?.value) input.value = col(v.source, v.values);
    if (v.source.roles?.baseline) input.baseline = col(v.source, v.values);
  }
  return input;
}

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

  constructor(options?: VisualConstructorOptions) {
    if (!options) throw new Error("options");
    this.host = options.host;
    this.root = createRoot(options.element);
    this.service = new FormattingSettingsService(this.host.createLocalizationManager());
    this.menu = this.host.createSelectionManager();
    options.element.addEventListener("contextmenu", (e) => {
      this.menu.showContextMenu({}, { x: e.clientX, y: e.clientY });
      e.preventDefault();
    });
  }

  public update(options: VisualUpdateOptions): void {
    this.host.eventService.renderingStarted(options);
    try {
      const dv = options.dataViews?.[0];
      this.settings = tidy(this.service.populateFormattingSettingsModel(Settings, dv as DataView));
      const { baseline, view } = this.settings;
      const n = baseline.number.value as number | null | undefined;
      const byNumber = baseline.mode.value.value === "number" && typeof n === "number" && Number.isFinite(n);
      const locale = this.host.locale || "en-US", picked = view.lang.value.value;
      const p = this.host.colorPalette as powerbi.extensibility.ISandboxExtendedColorPalette;
      const contrast: Contrast | undefined = p?.isHighContrast ? { fg: p.foreground.value, bg: p.background.value, pick: p.foregroundSelected.value } : undefined;
      const data = receive(readInput(dv), byNumber ? n : null);
      // 파워BI가 다 그렸는지 알 수 있게 바로 그린다
      flushSync(() => this.root.render(createElement(App, {
        data, contrast,
        width: options.viewport.width, height: options.viewport.height,
        lang: picked === "auto" ? (locale.toLowerCase().startsWith("ko") ? "ko" : "en") : picked as "ko" | "en",
        theme: view.theme.value.value as "light" | "dark",
        format: makeFormat(data.value?.format, locale),
        min: Number(baseline.min.value.value) || 2, first: view.chart.value.value as Kind, rise: view.rise.value,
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
