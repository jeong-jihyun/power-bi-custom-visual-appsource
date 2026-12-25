import { formattingSettings as fs } from "powerbi-visuals-utils-formattingmodel";

const MODES = [{ value: "field", displayName: "From the data", displayNameKey: "Mode_Field" }, { value: "number", displayName: "Single number", displayNameKey: "Mode_Number" }];
const THEMES = [{ value: "light", displayName: "Light", displayNameKey: "Light" }, { value: "dark", displayName: "Dark", displayNameKey: "Dark" }];
const LANGS = [{ value: "auto", displayName: "Same as Power BI", displayNameKey: "Lang_Auto" }, { value: "ko", displayName: "한국어" }, { value: "en", displayName: "English" }];
const MINS = ["1", "2", "3", "5"].map((v) => ({ value: v, displayName: v }));
const CHARTS = [{ value: "line", displayName: "Line", displayNameKey: "C_line" }, { value: "area", displayName: "Area", displayNameKey: "C_area" }, { value: "step", displayName: "Step", displayNameKey: "C_step" }, { value: "bar", displayName: "Bars", displayNameKey: "C_bar" }, { value: "dot", displayName: "Points", displayNameKey: "C_dot" }, { value: "range", displayName: "Range by time", displayNameKey: "C_range" }];

class BaselineCard extends fs.SimpleCard {
  name = "baseline";
  displayName = "Baseline";
  displayNameKey = "Card_Baseline";
  mode = new fs.ItemDropdown({ name: "mode", displayName: "Baseline source", displayNameKey: "Mode", items: MODES, value: MODES[0] });
  number = new fs.NumUpDown({ name: "number", displayName: "Baseline", displayNameKey: "Number", value: undefined as unknown as number });
  min = new fs.ItemDropdown({ name: "min", displayName: "Consecutive samples required", displayNameKey: "Min", items: MINS, value: MINS[1] });
  slices: fs.Slice[] = [this.mode, this.number, this.min];
}
class ViewCard extends fs.SimpleCard {
  name = "view";
  displayName = "Display";
  displayNameKey = "Card_View";
  theme = new fs.ItemDropdown({ name: "theme", displayName: "Background", displayNameKey: "Theme", items: THEMES, value: THEMES[0] });
  lang = new fs.ItemDropdown({ name: "lang", displayName: "Visual language", displayNameKey: "Lang", items: LANGS, value: LANGS[0] });
  chart = new fs.ItemDropdown({ name: "chart", displayName: "Chart shown first", displayNameKey: "Chart", items: CHARTS, value: CHARTS[0] });
  rise = new fs.ToggleSwitch({ name: "rise", displayName: "Show steady rises", displayNameKey: "Rise", value: true });
  slices: fs.Slice[] = [this.chart, this.rise, this.theme, this.lang];
}
export class Settings extends fs.Model {
  baseline = new BaselineCard();
  view = new ViewCard();
  cards = [this.baseline, this.view];
}
// 이름표는 stringResources의 한국어·영어에서 가져온다
/** 숫자로 정하기를 골랐을 때만 숫자 칸을 보여 준다 */
export function tidy(s: Settings): Settings {
  s.baseline.number.visible = s.baseline.mode.value.value === "number";
  return s;
}
