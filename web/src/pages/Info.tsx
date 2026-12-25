import type { ReactNode } from "react";
import { Big, themeStyle, Thumb, useBack, useExamples } from "../charts";
import { Link, useT } from "../site";
import type { ThemeId } from "../../../visual/src/themes";

/** 제목과 내용이 든 상자. 모든 페이지가 같은 모양을 쓴다. */
const Box = ({ title, children, wide }: { title: string; children: ReactNode; wide?: boolean }) => <div className={`card box${wide ? " wide" : ""}`}><h2>{title}</h2>{children}</div>;

const THEMES4: [ThemeId, "light" | "dark"][] = [["base", "light"], ["lav", "dark"], ["cvd", "light"], ["sea", "dark"]];
export function About() {
  const t = useT(), back = useBack(), { fit, name } = useExamples(), look = themeStyle(back), sbd = `sbd plain ${back}`;
  const rows: [string, string][] = [[t("기준", "Baseline"), t("자동 계산이 아니라 내가 정한 값. 시간대마다 달라도 돼요", "Your own number, not an automatic one. It can change by time of day")], [t("결과", "Result"), t("점이 아니라 구간. 시작, 끝, 이어진 시간을 목록으로 보여 줘요", "Intervals with a start, an end and a duration, not single points")], [t("차트", "Charts"), t("선 하나가 아니라 112종", "112 types instead of one line")]];
  return (
    <section data-view="about">
      <h1>{t("언제부터, 얼마나 벗어났는지 알려 줘요", "See when it went over, for how long and by how much")}</h1><p className="lead">{t("파워BI 보고서에 넣는 차트예요. 시간, 측정값, 기준값을 넣으면 기준을 벗어난 구간을 찾아 줘요. 모든 기능이 무료예요.", "A visual for Power BI reports. Add a time, a value and a baseline, and it finds every stretch above the baseline. Every feature is free.")}</p>
      <a className="btn pri" href="/visual/signalboard.pbiviz" download="signalboard.pbiviz">{t("설치 파일 받기", "Download the visual")}</a><Link to="/guide" className="btn">{t("넣는 방법", "How to add it")}</Link>
      <div className="boxes">
        <Box wide title={t("벗어난 구간을 찾아요", "Finds the intervals")}><p>{t("몇 시부터 몇 분간, 얼마나 벗어났는지 표시해요. 보고용 문장도 복사할 수 있어요.", "Marks when each one began, how long it lasted and how far it went. You can copy a ready-made summary too.")}</p><div className={sbd} style={look}><Big id="line" data={fit.get("line")!} ratio={0.3} /></div></Box>
        <Box title={t("차트 112종", "112 charts")}><p>{t("내 데이터로 그린 작은 그림을 보고 골라요.", "Pick from small previews drawn with your data.")} <Link to="/charts">{t("모두 보기", "See them all")}</Link></p><div className={sbd} style={look}><div className="six">{["bar", "heat", "calendar", "control", "violin", "sankey"].map((id) => <div key={id} className="card"><Thumb id={id} data={fit.get(id)!.data} /><b>{name(id)[0]}</b></div>)}</div></div></Box>
        <Box title={t("지점과 설비를 나란히", "Stores and machines side by side")}><p>{t("구분 칸에 항목을 넣으면 나뉘어요. 눌러서 숫자를 확인해요.", "Add a field to Group to split the data. Tap a mark to read its numbers.")}</p><div className={sbd} style={look}><Big id="stacked" data={fit.get("stacked")!} /></div></Box>
        <Box title={t("색 테마 7종", "Seven color themes")}><p>{t("색약 배려, 고대비, 흑백 인쇄도 있어요. 내 색을 직접 골라도 돼요.", "Including color-blind friendly, high contrast and print. You can also choose your own.")}</p><div className="four">{THEMES4.map(([id, b]) => <div key={id} className={`sbd plain ${b}`} style={{ ...themeStyle(b, id), background: "var(--p)" }}><Thumb id="line" data={fit.get("line")!.data} /></div>)}</div></Box>
        <Box title={t("폰에서도 그대로", "Works on phones too")}><p>{t("화면 크기에 맞춰 배치가 바뀌고, 키보드로도 차트를 고르고 값을 읽어요. 데이터는 보고서 밖으로 나가지 않아요.", "The layout adapts to the screen, and you can pick charts and read values by keyboard. Your data never leaves the report.")} <Link to="/">{t("써 보기", "Try it")}</Link></p><div className={sbd} style={look}><Big id="heat" data={fit.get("heat")!} /></div></Box>
        <Box wide title={t("파워BI 기본 이상 탐지와 다른 점", "How it differs from built-in anomaly detection")}><dl className="rows">{rows.map(([a, b]) => <div key={a}><dt>{a}</dt><dd>{b}</dd></div>)}</dl></Box>
      </div>
    </section>
  );
}
const ISSUES = "https://github.com/jeong-jihyun/power-bi-custom-visual-appsource/issues";
export function Support() {
  const t = useT();
  const qa: [string, string][] = [
    [t("“시각을 읽지 못했어요”가 나와요", "It says it couldn’t read the times"), t("파워BI가 시각을 연, 분기, 월로 쪼갠 상태예요. ‘시간’ 칸의 항목 옆 화살표를 누르고 ‘날짜 계층 구조’ 대신 항목 이름을 골라요.", "Power BI split the time into year, quarter and month. In Time, open the arrow next to the field and pick the field name instead of Date Hierarchy.")],
    [t("기준값이 없어요", "I have no baseline field"), t("서식 창의 ‘기준’에서 숫자 하나로 정할 수 있어요.", "Set a single number under Baseline in the Format pane.")],
    [t("데이터가 일부만 보여요", "Only part of my data appears"), t("15만 개까지 보여 줘요. 넘으면 화면에 알려 주니 조회 기간을 줄여 주세요.", "Up to 150,000 values are shown. A note appears beyond that. Shorten the date range to see the rest.")],
    [t("구간이 장애라는 뜻인가요?", "Does an interval mean an incident?"), t("아니에요. 기준을 연속으로 넘은 시간일 뿐이고, 원인이나 장애를 확정하지 않아요.", "No. It only means the value stayed above the baseline. It does not confirm an incident or a cause.")],
  ];
  return (
    <section data-view="support"><h1>{t("지원", "Support")}</h1><p className="lead">{t("자주 묻는 것과 문의하는 곳이에요.", "Common questions and how to reach us.")}</p>
      <div className="boxes"><Box title={t("파워BI에 넣는 방법", "How to add it to Power BI")}><p>{t("그림을 보며 한 단계씩 따라 할 수 있어요.", "Follow the pictures, one step at a time.")} <Link to="/guide">{t("사용법 열기", "Open the guide")}</Link></p></Box>
      {qa.map(([q, a]) => <Box key={q} title={q}><p>{a}</p></Box>)}
      <Box title={t("문의", "Contact")}><p><a href={ISSUES}>{t("GitHub 문의 게시판", "GitHub issues")}</a>{t("에 남겨 주세요. 누구나 볼 수 있으니 회사 이름, 실제 데이터, 개인정보는 적지 말아 주세요.", " are the place to ask. They are public, so please leave out company names, real data and personal information.")}</p></Box></div>
    </section>
  );
}
export function Privacy() {
  const t = useT();
  const parts: [string, string][] = [
    [t("차트는 데이터를 모으지 않아요", "The visual collects nothing"), t("SIGNALBOARD 차트는 보고서의 데이터를 파워BI 안에서만 계산해요. 만든 사람이나 다른 곳으로 보내지 않고, 사용 기록도 모으지 않아요. 인터넷에 따로 접속하지도 않아요.", "SIGNALBOARD processes report data only inside Power BI. It sends nothing to the developer or anyone else, records no usage, and makes no network requests of its own.")],
    [t("보고서에 저장되는 것", "What is saved in your report"), t("서식 창에서 정한 것(기준 숫자, 차트 종류, 색, 제목 등)만 파워BI가 보고서 파일에 저장해요.", "Only the settings you choose in the Format pane, such as the baseline number, chart type, colors and title. Power BI stores them in the report file.")],
    [t("복사 단추", "Copy button"), t("누를 때만 요약 문장이나 표를 내 기기의 클립보드에 넣어요.", "Places the summary or table on your device’s clipboard, only when you press it.")],
    [t("이 웹사이트", "This website"), t("확인 화면에 넣은 데이터는 내 브라우저 안에서만 쓰여요. 고른 언어, 별표한 차트, 보던 사용법 단계는 내 브라우저에만 저장돼요. 이 사이트는 방문 분석 도구나 광고를 쓰지 않아요. 사이트를 제공하는 Vercel과 글꼴을 제공하는 jsDelivr는 접속할 때 IP 주소 같은 기본 접속 기록을 처리할 수 있어요.", "Data you enter on the Try page stays in your browser. Your language, starred charts and guide step are saved only in your browser. This site has no analytics or ads. Vercel, which hosts the site, and jsDelivr, which serves the font, may process basic connection records such as IP addresses.")],
  ];
  return (
    <section data-view="privacy"><h1>{t("개인정보 처리", "Privacy policy")}</h1><p className="lead">{t("시행일 2026년 12월 26일", "Effective December 26, 2026")}</p>
      <div className="boxes">{parts.map(([h, b]) => <Box key={h} title={h}><p>{b}</p></Box>)}
      <Box title={t("구입과 문의", "Purchases and contact")}><p>{t("지금은 무료라 결제 정보를 다루지 않아요. 바뀌면 이 페이지를 먼저 고칠게요. 문의는 ", "The visual is free, so no payment data is handled. If that changes, this page will be updated first. For questions, see ")}<Link to="/support">{t("지원 페이지", "Support")}</Link>{t("에서 받아요.", ".")}</p></Box></div>
    </section>
  );
}
