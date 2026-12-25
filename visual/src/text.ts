import type { Status } from "./receive";
export type Lang = "ko" | "en";
type Msg = [title: string, body: string];

export const TEXT = {
  ko: {
    got: (n: string) => [`데이터 `, `${n}개`, `를 받았어요`] as const,
    range: (a: string, b: string) => `${a}부터 ${b}까지`,
    copy: "받은 표 복사", copied: "복사했어요", manual: "자동 복사가 막혀 있어요. 아래 글자를 길게 누르거나 Ctrl+C로 복사해 주세요.",
    facts: ["측정 횟수", "최고값", "빈 값"], chart: "선", desc: "시간에 따라 어떻게 변했는지 봅니다.",
    over: "기준을 넘은 측정", overN: (n: string, p: string) => `${n}개 (${p})`, noBase: "기준값이 없어요. 기준값 칸에 항목을 넣거나, 서식에서 숫자로 정해 주세요. 임의로 만들지 않아요.",
    items: "받은 항목", time: "시간", value: "측정값", baseline: "기준값", none: "없음", ex: "예: ", byNumber: "숫자로 정한 기준",
    fixed: "데이터를 이렇게 정리했어요", sorted: "시간 순서로 다시 놓았어요", dup: (n: string) => `같은 시각 ${n}개는 마지막 값을 썼어요`, noTime: (n: string) => `시각이 없는 ${n}개는 뺐어요`, empty: (n: string) => `빈 값 ${n}개는 선을 잇지 않았어요`,
    more: (n: string) => `데이터가 많아 처음 받은 ${n}개만 보여 줘요.`,
    table: "숫자를 표로 보기", first: (n: string) => `처음 ${n}개만 보여 줘요. 전체는 ‘받은 표 복사’로 가져갈 수 있어요.`, blank: "값 없음",
    keys: "좌우 화살표 키로 값을 볼 수 있어요.", summary: (n: string, lo: string, hi: string) => `측정 ${n}개, 최저 ${lo}, 최고 ${hi}.`,
    msg: {
      empty: ["시간과 측정값을 넣어 주세요", "오른쪽 데이터 창에서 항목을 끌어다 ‘시간’과 ‘측정값’ 칸에 놓으면 차트가 그려져요."],
      "need-time": ["시간 항목이 필요해요", "측정한 시각이 든 항목을 ‘시간’ 칸에 놓아 주세요."],
      "need-value": ["측정값 항목이 필요해요", "살펴볼 숫자 항목을 ‘측정값’ 칸에 놓아 주세요."],
      "bad-time": ["시각을 읽지 못했어요", "‘시간’ 칸에서 항목 옆 화살표를 누르고 ‘날짜 계층 구조’ 대신 항목 이름을 골라 주세요. 연도나 월만으로는 그릴 수 없어요."],
      "no-data": ["받은 데이터가 없어요", "보고서의 필터나 조회 기간을 확인해 주세요."],
      "no-value": ["측정값에 숫자가 없어요", "‘측정값’ 칸에 숫자 항목을 넣었는지 확인해 주세요."],
      few: ["비교하기에 데이터가 부족해요", "측정값이 5개보다 적어요. 조회 기간을 늘려 주세요."],
    } as Record<Exclude<Status, "ready">, Msg>,
  },
  en: {
    got: (n: string) => [`Received `, n, ` data points`] as const,
    range: (a: string, b: string) => `${a} to ${b}`,
    copy: "Copy data as table", copied: "Copied", manual: "Automatic copy is blocked. Select the text below and copy it with Ctrl+C.",
    facts: ["Samples", "Highest", "Blanks"], chart: "Line", desc: "How the value changed over time.",
    over: "Above baseline", overN: (n: string, p: string) => `${n} (${p})`, noBase: "No baseline. Add a field to Baseline or set a number under Format. We never make one up.",
    items: "Fields received", time: "Time", value: "Value", baseline: "Baseline", none: "None", ex: "e.g. ", byNumber: "Set as a number",
    fixed: "How the data was tidied", sorted: "Put back in time order", dup: (n: string) => `${n} repeated times: kept the last value`, noTime: (n: string) => `${n} rows without a time were left out`, empty: (n: string) => `${n} blanks are shown as gaps`,
    more: (n: string) => `Too much data to show. Only the first ${n} rows are used.`,
    table: "View as table", first: (n: string) => `First ${n} rows. Use “Copy data as table” for all of them.`, blank: "Blank",
    keys: "Use the left and right arrow keys to read values.", summary: (n: string, lo: string, hi: string) => `${n} samples, lowest ${lo}, highest ${hi}.`,
    msg: {
      empty: ["Add a time and a value", "Drag fields from the Data pane into Time and Value to draw the chart."],
      "need-time": ["A time field is needed", "Drop the field with measurement times into Time."],
      "need-value": ["A value field is needed", "Drop the number you want to watch into Value."],
      "bad-time": ["Couldn’t read the times", "In Time, open the arrow next to the field and pick the field name instead of Date Hierarchy. A year or month alone can’t be drawn."],
      "no-data": ["No data received", "Check the report filters or date range."],
      "no-value": ["No numbers in Value", "Make sure the field in Value is a number."],
      few: ["Not enough data to compare", "Fewer than 5 samples. Try a longer date range."],
    } as Record<Exclude<Status, "ready">, Msg>,
  },
};
