// Minimal, dependency-free SVG chart helpers. No charting library required —
// just plain SVG strings, which keeps the whole front end framework-free.

const AXIS = '#8fb3a0';
const GRID = '#1e3a2a';

export function barChartHorizontal(data, { key = 'count', labelKey = 'category', colors } = {}) {
  const w = 520, h = 240, padL = 100, padR = 20, padT = 10, padB = 20;
  const max = Math.max(1, ...data.map((d) => d[key]));
  const rowH = (h - padT - padB) / Math.max(1, data.length);
  const bars = data.map((d, i) => {
    const barW = ((w - padL - padR) * d[key]) / max;
    const y = padT + i * rowH + rowH * 0.2;
    const fill = colors ? colors[i % colors.length] : '#22c55e';
    return `
      <text x="${padL - 8}" y="${y + rowH * 0.3 + 4}" text-anchor="end" font-size="11" fill="${AXIS}">${esc(d[labelKey])}</text>
      <rect x="${padL}" y="${y}" width="${Math.max(2, barW)}" height="${rowH * 0.6}" rx="6" fill="${fill}"></rect>
      <text x="${padL + barW + 6}" y="${y + rowH * 0.3 + 4}" font-size="11" fill="${AXIS}">${d[key]}</text>`;
  }).join('');
  return `<svg class="chart-svg" viewBox="0 0 ${w} ${h}" xmlns="http://www.w3.org/2000/svg">
    <line x1="${padL}" y1="${padT}" x2="${padL}" y2="${h - padB}" stroke="${GRID}" />
    ${bars}
  </svg>`;
}

export function barChartVertical(data, { key = 'count', labelKey = 'name', colors, angledLabels = false } = {}) {
  const w = 520, h = 240, padL = 40, padR = 10, padT = 10, padB = angledLabels ? 55 : 30;
  const max = Math.max(1, ...data.map((d) => d[key]));
  const colW = (w - padL - padR) / Math.max(1, data.length);
  const bars = data.map((d, i) => {
    const barH = ((h - padT - padB) * d[key]) / max;
    const x = padL + i * colW + colW * 0.15;
    const y = h - padB - barH;
    const fill = colors ? colors[i % colors.length] : '#22c55e';
    const labelTransform = angledLabels
      ? `transform="rotate(-25 ${x + colW * 0.35} ${h - padB + 14})"`
      : '';
    return `
      <rect x="${x}" y="${y}" width="${colW * 0.7}" height="${Math.max(1, barH)}" rx="6" fill="${fill}"></rect>
      <text x="${x + colW * 0.35}" y="${y - 6}" text-anchor="middle" font-size="11" fill="${AXIS}">${d[key]}</text>
      <text x="${x + colW * 0.35}" y="${h - padB + 14}" text-anchor="${angledLabels ? 'end' : 'middle'}" font-size="10" fill="${AXIS}" ${labelTransform}>${esc(d[labelKey])}</text>`;
  }).join('');
  return `<svg class="chart-svg" viewBox="0 0 ${w} ${h}" xmlns="http://www.w3.org/2000/svg">
    <line x1="${padL}" y1="${h - padB}" x2="${w - padR}" y2="${h - padB}" stroke="${GRID}" />
    ${bars}
  </svg>`;
}

export function pieChart(data, colorMap, { donut = true } = {}) {
  const w = 260, h = 220, cx = w / 2, cy = h / 2 - 5, rOuter = 85, rInner = donut ? 50 : 0;
  const total = data.reduce((s, d) => s + d.value, 0) || 1;
  let angle = -Math.PI / 2;
  const slices = data.filter((d) => d.value > 0).map((d) => {
    const frac = d.value / total;
    const startAngle = angle;
    const endAngle = angle + frac * Math.PI * 2;
    angle = endAngle;
    const largeArc = frac > 0.5 ? 1 : 0;
    const x1o = cx + rOuter * Math.cos(startAngle), y1o = cy + rOuter * Math.sin(startAngle);
    const x2o = cx + rOuter * Math.cos(endAngle), y2o = cy + rOuter * Math.sin(endAngle);
    const x1i = cx + rInner * Math.cos(endAngle), y1i = cy + rInner * Math.sin(endAngle);
    const x2i = cx + rInner * Math.cos(startAngle), y2i = cy + rInner * Math.sin(startAngle);
    const path = rInner > 0
      ? `M ${x1o} ${y1o} A ${rOuter} ${rOuter} 0 ${largeArc} 1 ${x2o} ${y2o} L ${x1i} ${y1i} A ${rInner} ${rInner} 0 ${largeArc} 0 ${x2i} ${y2i} Z`
      : `M ${cx} ${cy} L ${x1o} ${y1o} A ${rOuter} ${rOuter} 0 ${largeArc} 1 ${x2o} ${y2o} Z`;
    return `<path d="${path}" fill="${colorMap[d.name] || '#22c55e'}"></path>`;
  }).join('');
  const legend = data.map((d) => `<span><span class="legend-dot" style="background:${colorMap[d.name] || '#22c55e'}"></span>${esc(d.name)} (${d.value})</span>`).join('');
  return `<svg class="chart-svg" viewBox="0 0 ${w} ${h}" xmlns="http://www.w3.org/2000/svg">${slices}</svg>
    <div class="chart-legend">${legend}</div>`;
}

export function lineChart(data, { key = 'reports', labelKey = 'month' } = {}) {
  const w = 560, h = 200, padL = 30, padR = 15, padT = 15, padB = 25;
  const max = Math.max(1, ...data.map((d) => d[key]));
  const colW = (w - padL - padR) / Math.max(1, data.length - 1);
  const points = data.map((d, i) => {
    const x = padL + i * colW;
    const y = padT + (h - padT - padB) * (1 - d[key] / max);
    return { x, y, d };
  });
  const path = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');
  const dots = points.map((p) => `<circle cx="${p.x}" cy="${p.y}" r="3" fill="#22c55e"></circle>`).join('');
  const labels = points.map((p) => `<text x="${p.x}" y="${h - padB + 16}" text-anchor="middle" font-size="10" fill="${AXIS}">${esc(p.d[labelKey])}</text>`).join('');
  return `<svg class="chart-svg" viewBox="0 0 ${w} ${h}" xmlns="http://www.w3.org/2000/svg">
    <line x1="${padL}" y1="${h - padB}" x2="${w - padR}" y2="${h - padB}" stroke="${GRID}" />
    <path d="${path}" fill="none" stroke="#22c55e" stroke-width="2"></path>
    ${dots}${labels}
  </svg>`;
}

function esc(str) {
  return String(str ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
