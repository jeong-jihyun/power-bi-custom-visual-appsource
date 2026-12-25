import { useState, type ReactNode } from "react";
import { useSite } from "../site";
import { useInfo } from "./Try";

/** 한 번에 한 단계만 보여 준다. 나갔다 와도 보던 단계에서 이어진다. */
export function Guide() {
  const { lang } = useSite(), info = useInfo(), ko = lang === "ko";
  const [at, setAt] = useState(() => { try { return Math.min(5, Number(sessionStorage.getItem("sb-step")) || 0); } catch { return 0; } });
  const show = (i: number) => { setAt(i); try { sessionStorage.setItem("sb-step", String(i)); } catch { /* 저장이 막힘 */ } };
  const files = <p><a className="btn pri" id="file" href="/visual/signalboard.pbiviz" download="signalboard.pbiviz">{ko ? "설치 파일 내려받기" : "Download the visual"}{info && ` (${info.kb}KB)`}</a><a className="btn" href="/sample.csv" download="signalboard-sample.csv">{ko ? "예시 데이터 내려받기" : "Download sample data"}</a></p>;
  const fields = (a: string[], b: string[], x: string, y: string) => <div className="mock pair"><div><small>{x}</small>{a.map((n) => <b key={n}>{n}</b>)}</div><div className="ars">{a.map((n) => <span key={n}>→</span>)}</div><div><small>{y}</small>{b.map((n) => <b key={n} className="to">{n}</b>)}</div></div>;
  const steps: [string, ReactNode][] = ko ? [
    ["파일 두 개를 받아요", <><p>둘 다 보통 ‘다운로드’ 폴더에 저장돼요.</p>{files}<p className="soft">설치 파일은 두 번 눌러 여는 파일이 아니에요. 파워BI의 ‘파일 열기’에서도 보이지 않아요. 3단계에서 가져와요.</p></>],
    ["예시 데이터를 불러와요", <><p>파워BI에서 <b>빈 보고서</b>를 열고, 위쪽 <b>홈</b>의 <b>데이터</b>를 누른 다음 <b>텍스트/CSV</b>를 골라요.</p><img src="/steps/data.webp" width="860" height="248" alt="홈 메뉴에서 데이터 단추에 빨간 동그라미" /><p>받은 <b>signalboard-sample.csv</b>를 열고, 미리 보기 창 아래의 <b>로드</b>를 눌러요.</p><p className="ok">오른쪽 데이터 창에 signalboard-sample이 생기면 됐어요.</p></>],
    ["차트를 가져와요", <><p>오른쪽 <b>시각화</b> 창에서 아이콘 맨 아랫줄의 <b>점 세 개</b>를 누르고 <b>파일에서 시각적 개체 가져오기</b>를 눌러요.</p><img className="tall" src="/steps/more.webp" width="360" height="670" alt="시각화 창 맨 아랫줄의 점 세 개에 빨간 동그라미" /><p><b>signalboard.pbiviz</b>를 골라 열어요. 주의 안내가 나오면 <b>가져오기</b>를 눌러요.</p><p className="ok">점 세 개 옆에 파란 아이콘이 생기면 됐어요.</p></>],
    ["차트를 놓고 크게 늘려요", <><p>새로 생긴 <b>파란 아이콘</b>을 <b>한 번만</b> 눌러요. 두 번 누르면 차트가 두 개 생겨요.</p><div className="mock wide"><span className="mi"><img src="/icon.png" alt="" width="30" height="30" /></span><span className="ar">→</span><span className="mb">시간과 측정값을 넣어 주세요<i /></span></div><p>차트 오른쪽 아래 모서리를 끌어서 화면 가득 늘려요. 작으면 차트만 나오고 메뉴가 안 보여요.</p><p className="ok">“시간과 측정값을 넣어 주세요”가 보이면 됐어요. 고장이 아니라 데이터를 기다리는 화면이에요.</p></>],
    ["항목 세 개를 칸에 넣어요", <><p>차트를 한 번 눌러 선택하고, 오른쪽 <b>데이터</b> 창의 항목을 <b>시각화</b> 창 아래의 칸으로 끌어다 놓아요.</p>{fields(["측정시각", "처리시간(ms)", "기준(ms)"], ["시간", "측정값", "기준값"], "데이터 창", "시각화 창의 칸")}<p className="soft">항목이 안 보이면 데이터 창에서 signalboard-sample 앞의 화살표를 눌러 펼쳐요.</p><p className="soft">지점이나 설비별로 나눠 보려면 그 항목을 <b>구분</b> 칸에, 처리 건수 같은 숫자는 <b>크기</b> 칸에 더 넣어요. 안 넣어도 돼요.</p><p className="ok">차트가 그려지면 끝이에요.</p></>],
    ["“시각을 읽지 못했어요”가 나오면", <><p>파워BI가 시각을 연, 분기, 월로 쪼갰기 때문이에요. <b>시간</b> 칸의 <b>측정시각</b> 옆 화살표를 누르고, <b>날짜 계층 구조</b> 대신 <b>측정시각</b>을 골라요.</p><div className="mock menu"><b className="to">측정시각 ⌄</b><div><span className="pickme">✓ 측정시각</span><span>날짜 계층 구조</span></div></div><p>다른 차트로 바꾸려면 차트 안의 <b>차트</b> 탭에서 골라요. 내 데이터를 쓸 때도 2단계와 5단계만 다시 하면 돼요.</p></>],
  ] : [
    ["Get two files", <><p>Both usually land in your Downloads folder.</p>{files}<p className="soft">Do not double-click the visual file, and it will not appear under File, Open. You import it in step 3.</p></>],
    ["Load the sample data", <><p>Open a <b>blank report</b>, then on <b>Home</b> select <b>Get data</b> and <b>Text/CSV</b>.</p><img src="/steps/data.webp" width="860" height="248" alt="Home ribbon with the Get data button circled, shown in Korean" /><p>Open <b>signalboard-sample.csv</b> and select <b>Load</b> under the preview.</p><p className="ok">You are done when signalboard-sample appears in the Data pane.</p></>],
    ["Import the visual", <><p>In the <b>Visualizations</b> pane, select the <b>three dots</b> on the last row of icons, then <b>Import a visual from a file</b>.</p><img className="tall" src="/steps/more.webp" width="360" height="670" alt="The three dots on the last row circled, shown in Korean" /><p>Choose <b>signalboard.pbiviz</b>. If a caution appears, select <b>Import</b>.</p><p className="ok">You are done when a blue icon appears next to the three dots.</p></>],
    ["Place it and make it large", <><p>Select the new <b>blue icon once</b>. Selecting it twice adds two visuals.</p><div className="mock wide"><span className="mi"><img src="/icon.png" alt="" width="30" height="30" /></span><span className="ar">→</span><span className="mb">Add a time and a value<i /></span></div><p>Drag the lower right corner until it fills the page. When it is small, only the chart shows, without the menu.</p><p className="ok">“Add a time and a value” means it is waiting for data. Nothing is broken.</p></>],
    ["Add three fields", <><p>Select the visual, then drag fields from the <b>Data</b> pane into the wells under <b>Visualizations</b>. The sample file uses Korean names.</p>{fields(["측정시각 (time)", "처리시간(ms) (value)", "기준(ms) (baseline)"], ["Time", "Value", "Baseline"], "Data pane", "Field wells")}<p className="soft">To compare stores or machines, add that field to <b>Group</b>. Add a count to <b>Size</b> if you have one. Both are optional.</p><p className="ok">When the chart appears, you are finished.</p></>],
    ["If it couldn’t read the times", <><p>Power BI split the time into year, quarter and month. In <b>Time</b>, open the arrow next to the field and pick the <b>field name</b> instead of <b>Date Hierarchy</b>.</p><div className="mock menu"><b className="to">Time ⌄</b><div><span className="pickme">✓ Time</span><span>Date Hierarchy</span></div></div><p>To switch charts, use the <b>Charts</b> tab inside the visual. For your own data, repeat only steps 2 and 5.</p></>],
  ];
  return (
    <section data-view="install">
      <h1>{ko ? "파워BI에서 쓰는 방법" : "Using it in Power BI"}</h1><p className="lead">{ko ? "Windows PC의 Power BI Desktop에서 해요. 한 단계씩 따라 하면 차트가 나와요." : "Use Power BI Desktop on a Windows PC and follow one step at a time."}</p>
      <div className="guide card" id="guide">
        <div className="gh"><b id="gn" aria-live="polite">{ko ? `${at + 1} / 6 단계` : `Step ${at + 1} of 6`}</b><div className="gdots" id="gd">{steps.map(([n], i) => <button key={i} aria-label={ko ? `${i + 1}단계: ${n}` : `Step ${i + 1}: ${n}`} aria-current={i === at ? "step" : undefined} onClick={() => show(i)}>{i + 1}</button>)}</div></div>
        <div className="gs"><h2>{steps[at][0]}</h2>{steps[at][1]}</div>
        <div className="gb"><button className="btn" id="gp" disabled={!at} onClick={() => show(at - 1)}>{ko ? "이전" : "Back"}</button><button className="btn pri" id="gx" onClick={() => show((at + 1) % 6)}>{at === 5 ? (ko ? "처음부터 다시" : "Start again") : ko ? "다 했어요, 다음" : "Done, next"}</button></div>
      </div>
    </section>
  );
}
