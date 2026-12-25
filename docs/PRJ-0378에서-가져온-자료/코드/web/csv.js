const DAY = Date.UTC(2026, 11, 24);

/** "14:05", "2026-12-24 14:05(:00)", ISO 형식을 읽는다. 화면에는 적힌 시각 그대로 보인다. */
export function parseTime(s) {
  const h = /^(\d{1,2}):(\d{2})(?::(\d{2}))?$/.exec(s);
  if (h) {
    return +h[1] < 24 && +h[2] < 60 && +(h[3] ?? 0) < 60 ? DAY + ((+h[1] * 60 + +h[2]) * 60 + +(h[3] ?? 0)) * 1000 : null;
  }
  const d = /^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})(?:[T ](\d{1,2}):(\d{2})(?::(\d{2}))?)?/.exec(s);
  return d ? Date.UTC(+d[1], +d[2] - 1, +d[3], +(d[4] ?? 0), +(d[5] ?? 0), +(d[6] ?? 0)) : null;
}

/** 쉼표 또는 엑셀에서 복사한 탭 구분 표를 Grafana가 건네주는 표(DataFrame) 모양으로 바꾼다. */
export function toFrames(text) {
  const lines = text.split(/\r?\n/).filter((l) => l.trim());
  if (lines.length < 1) {
    return [];
  }
  const sep = lines[0].includes('\t') ? '\t' : ',';
  const rows = lines.map((l) => l.split(sep).map((c) => c.trim().replace(/^"(.*)"$/, '$1')));
  const body = rows.slice(1);
  const fields = rows[0].map((name, k) => {
    const cells = body.map((r) => r[k] ?? '');
    const filled = cells.filter((c) => c !== '');
    const all = (f) => filled.length > 0 && filled.every(f);
    if (all((c) => parseTime(c) !== null)) {
      return { name, type: 'time', config: {}, values: cells.map((c) => (c ? parseTime(c) : null)) };
    }
    if (all((c) => Number.isFinite(Number(c)))) {
      return { name, type: 'number', config: {}, values: cells.map((c) => (c ? Number(c) : null)) };
    }
    return { name, type: 'string', config: {}, values: cells };
  });
  return [{ fields, length: body.length }];
}
