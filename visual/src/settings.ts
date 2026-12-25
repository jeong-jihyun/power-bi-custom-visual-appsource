import { formattingSettings as fs } from "powerbi-visuals-utils-formattingmodel";
import { KINDS } from "./Chart";
import { MORE } from "./more";
import { TEXT } from "./text";
import { THEME_IDS, THEMES } from "./themes";

const MODES = [{ value: "field", displayName: "From the data", displayNameKey: "Mode_Field" }, { value: "number", displayName: "Single number", displayNameKey: "Mode_Number" }];
const BACKS = [{ value: "light", displayName: "Light", displayNameKey: "Light" }, { value: "dark", displayName: "Dark", displayNameKey: "Dark" }];
const LANGS = [{ value: "auto", displayName: "Same as Power BI", displayNameKey: "Lang_Auto" }, { value: "ko", displayName: "한국어" }, { value: "en", displayName: "English" }];
const MINS = ["1", "2", "3", "5"].map((v) => ({ value: v, displayName: v }));
const CHARTS = [...KINDS.map((v) => ({ value: v as string, displayName: TEXT.en.kinds[v][0], displayNameKey: "C_" + v })), ...MORE.map((d) => ({ value: d.id, displayName: d.en[0], displayNameKey: "C_" + d.id }))];

class BaselineCard extends fs.SimpleCard {
  name = "baseline";
  displayName = "Baseline";
  displayNameKey = "Card_Baseline";
  mode = new fs.ItemDropdown({ name: "mode", displayName: "Baseline source", displayNameKey: "Mode", items: MODES, value: MODES[0] });
  number = new fs.NumUpDown({ name: "number", displayName: "Baseline", displayNameKey: "Number", value: undefined as unknown as number });
  min = new fs.ItemDropdown({ name: "min", displayName: "Consecutive samples required", displayNameKey: "Min", items: MINS, value: MINS[1] });
  slices: fs.Slice[] = [this.mode, this.number, this.min];
}
const COLORS = THEME_IDS.map((v) => ({ value: v as string, displayName: THEMES[v].en, displayNameKey: "T_" + v }));
const SIZES = [["90", "Small", "S_90"], ["100", "Normal", "S_100"], ["115", "Large", "S_115"], ["130", "Extra large", "S_130"]].map(([value, displayName, displayNameKey]) => ({ value, displayName, displayNameKey }));
const LINES = [["0.7", "Thin", "L_thin"], ["1", "Normal", "S_100"], ["1.6", "Thick", "L_thick"]].map(([value, displayName, displayNameKey]) => ({ value, displayName, displayNameKey }));
const on = (name: string, displayName: string, displayNameKey: string, value = true) => new fs.ToggleSwitch({ name, displayName, displayNameKey, value });

class ViewCard extends fs.SimpleCard {
  name = "view";
  displayName = "Display";
  displayNameKey = "Card_View";
  chart = new fs.ItemDropdown({ name: "chart", displayName: "Chart shown first", displayNameKey: "Chart", items: CHARTS, value: CHARTS[0] });
  title = new fs.TextInput({ name: "title", displayName: "Title", displayNameKey: "Title", value: "", placeholder: "" });
  rise = on("rise", "Show steady rises", "Rise");
  lang = new fs.ItemDropdown({ name: "lang", displayName: "Visual language", displayNameKey: "Lang", items: LANGS, value: LANGS[0] });
  slices: fs.Slice[] = [this.chart, this.title, this.rise, this.lang];
}
class ColorCard extends fs.SimpleCard {
  name = "color";
  displayName = "Colors";
  displayNameKey = "Card_Color";
  theme = new fs.ItemDropdown({ name: "theme", displayName: "Color theme", displayNameKey: "ThemeName", items: COLORS, value: COLORS[0] });
  back = new fs.ItemDropdown({ name: "back", displayName: "Background", displayNameKey: "Theme", items: BACKS, value: BACKS[0] });
  own = on("own", "Pick colors myself", "Own", false);
  value = new fs.ColorPicker({ name: "value", displayName: "Value", displayNameKey: "Role_Value", value: { value: "#0f6cbd" } });
  base = new fs.ColorPicker({ name: "base", displayName: "Baseline", displayNameKey: "Role_Baseline", value: { value: "#b85414" } });
  over = new fs.ColorPicker({ name: "over", displayName: "Above baseline", displayNameKey: "Over", value: { value: "#b3261e" } });
  slices: fs.Slice[] = [this.theme, this.back, this.own, this.value, this.base, this.over];
}
class ShapeCard extends fs.SimpleCard {
  name = "shape";
  displayName = "Size and lines";
  displayNameKey = "Card_Shape";
  size = new fs.ItemDropdown({ name: "size", displayName: "Text and chart size", displayNameKey: "Size", items: SIZES, value: SIZES[1] });
  line = new fs.ItemDropdown({ name: "line", displayName: "Line thickness", displayNameKey: "Line", items: LINES, value: LINES[1] });
  slices: fs.Slice[] = [this.size, this.line];
}
class ShowCard extends fs.SimpleCard {
  name = "show";
  displayName = "What to show";
  displayNameKey = "Card_Show";
  hero = on("hero", "Summary at the top", "Show_hero");
  menu = on("menu", "Intervals, charts, colors and data", "Show_menu");
  note = on("note", "Notes about the chart", "Show_note");
  table = on("table", "Numbers as a table", "Show_table");
  slices: fs.Slice[] = [this.hero, this.menu, this.note, this.table];
}
export class Settings extends fs.Model {
  baseline = new BaselineCard();
  view = new ViewCard();
  color = new ColorCard();
  shape = new ShapeCard();
  show = new ShowCard();
  cards = [this.baseline, this.view, this.color, this.shape, this.show];
}
// 이름표는 stringResources의 한국어·영어에서 가져온다
/** 고른 것에 필요한 칸만 보여 준다 */
export function tidy(s: Settings): Settings {
  s.baseline.number.visible = s.baseline.mode.value.value === "number";
  for (const x of [s.color.value, s.color.base, s.color.over]) x.visible = s.color.own.value;
  return s;
}
