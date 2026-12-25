import { Link, useSite, useT } from "../site";

export function About() {
  const { lang } = useSite(), t = useT();
  const shots: [number, string][] = [[1, t("기준을 벗어난 구간 두 개와 가장 컸던 때를 보여 주는 화면", "Two intervals above the baseline with the worst one highlighted")], [2, t("차트 112종을 작은 그림으로 고르는 화면", "Choosing among 112 charts from small previews")], [3, t("지점별 비율, 추이, 순위 비교", "Shares, trends and ranks by store")], [4, t("색 테마 네 가지 예", "Four of the seven color themes")], [5, t("폰과 폴더블 화면", "Phone and foldable layouts")]];
  const rows: [string, string][] = [[t("기준", "Baseline"), t("자동 계산이 아니라 내가 정한 값. 시간대마다 달라도 돼요", "Your own number, not an automatic one. It can change by time of day")], [t("결과", "Result"), t("점이 아니라 구간. 시작, 끝, 이어진 시간을 목록으로 보여 줘요", "Intervals with a start, an end and a duration, not single points")], [t("차트", "Charts"), t("선 하나가 아니라 112종", "112 types instead of one line")]];
  return (
    <section data-view="about" className="doc">
      <div className="big"><h1>{t("언제부터, 얼마나 벗어났는지 알려 줘요", "See when it went over, for how long and by how much")}</h1><p className="lead">{t("파워BI 보고서에 넣는 차트예요. 시간, 측정값, 기준값을 넣으면 기준을 벗어난 구간을 찾아 차트 112종과 문장으로 보여 줘요. 모든 기능이 무료예요.", "A visual for Power BI reports. Add a time, a value and a baseline, and it finds every stretch above the baseline, shown in 112 charts and one plain sentence. Every feature is free.")}</p>
        <a className="btn pri" href="/visual/signalboard.pbiviz" download="signalboard.pbiviz">{t("설치 파일 받기", "Download the visual")}</a><Link to="/guide" className="btn">{t("넣는 방법", "How to add it")}</Link></div>
      <div className="shots">{shots.map(([i, alt]) => <img key={i} src={`/img/${lang}-${i}.webp`} width="1366" height="768" alt={alt} />)}</div>
      <h2>{t("파워BI 기본 이상 탐지와 다른 점", "How it differs from built-in anomaly detection")}</h2>
      <table><tbody>{rows.map(([a, b]) => <tr key={a}><th>{a}</th><td>{b}</td></tr>)}</tbody></table>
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
    <section data-view="support" className="doc"><h1>{t("지원", "Support")}</h1><p className="lead">{t("자주 묻는 것과 문의하는 곳이에요.", "Common questions and how to reach us.")}</p>
      <h2>{t("파워BI에 넣는 방법", "How to add it to Power BI")}</h2><p>{t("그림을 보며 한 단계씩 따라 할 수 있어요.", "Follow the pictures, one step at a time.")} <Link to="/guide">{t("사용법 열기", "Open the guide")}</Link></p>
      {qa.map(([q, a]) => <div key={q}><h2>{q}</h2><p>{a}</p></div>)}
      <h2>{t("문의", "Contact")}</h2><p><a href={ISSUES}>{t("GitHub 문의 게시판", "GitHub issues")}</a>{t("에 남겨 주세요. 누구나 볼 수 있으니 회사 이름, 실제 데이터, 개인정보는 적지 말아 주세요.", " are the place to ask. They are public, so please leave out company names, real data and personal information.")}</p>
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
    <section data-view="privacy" className="doc"><h1>{t("개인정보 처리", "Privacy policy")}</h1><p className="lead">{t("시행일 2026년 12월 26일", "Effective December 26, 2026")}</p>
      {parts.map(([h, b]) => <div key={h}><h2>{h}</h2><p>{b}</p></div>)}
      <h2>{t("구입과 문의", "Purchases and contact")}</h2><p>{t("지금은 무료라 결제 정보를 다루지 않아요. 바뀌면 이 페이지를 먼저 고칠게요. 문의는 ", "The visual is free, so no payment data is handled. If that changes, this page will be updated first. For questions, see ")}<Link to="/support">{t("지원 페이지", "Support")}</Link>{t("에서 받아요.", ".")}</p>
    </section>
  );
}
