import { asset, fmt, report, shortDate } from './report';

const W = 1080;
const H = 1440;
const CN_FONT = '"Noto Sans SC Variable", "Noto Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
const NUM_FONT = '"Space Grotesk Variable", "Noto Sans SC Variable", "Noto Sans SC", sans-serif';

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.arcTo(x + w, y, x + w, y + rad, rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.arcTo(x + w, y + h, x + w - rad, y + h, rad);
  ctx.lineTo(x + rad, y + h);
  ctx.arcTo(x, y + h, x, y + h - rad, rad);
  ctx.lineTo(x, y + rad);
  ctx.arcTo(x, y, x + rad, y, rad);
  ctx.closePath();
}

function glow(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: string, strength = 1) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color);
  g.addColorStop(1, 'rgba(4, 9, 24, 0)');
  ctx.save();
  ctx.globalAlpha = strength;
  ctx.fillStyle = g;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
  ctx.restore();
}

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    if (!src) { resolve(null); return; }
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function drawCover(ctx: CanvasRenderingContext2D, img: HTMLImageElement | null, x: number, y: number, size: number, radius: number, label: string) {
  ctx.save();
  roundRect(ctx, x, y, size, size, radius);
  ctx.clip();
  const bg = ctx.createLinearGradient(x, y, x + size, y + size);
  bg.addColorStop(0, '#153b6b');
  bg.addColorStop(1, '#2a1a5e');
  ctx.fillStyle = bg;
  ctx.fillRect(x, y, size, size);
  if (img) {
    const scale = Math.max(size / img.naturalWidth, size / img.naturalHeight);
    const dw = img.naturalWidth * scale;
    const dh = img.naturalHeight * scale;
    ctx.drawImage(img, x + (size - dw) / 2, y + (size - dh) / 2, dw, dh);
  } else {
    ctx.fillStyle = '#f2f8ff';
    ctx.font = `800 ${size * 0.42}px ${CN_FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label.slice(0, 1) || '茶', x + size / 2, y + size / 2 + 2);
  }
  ctx.restore();
}

function fitFont(ctx: CanvasRenderingContext2D, text: string, maxWidth: number, start: number, min: number, weight: number | string, family: string) {
  let size = start;
  while (size > min) {
    ctx.font = `${weight} ${size}px ${family}`;
    if (ctx.measureText(text).width <= maxWidth) break;
    size -= 1;
  }
  return size;
}

function drawTrace(ctx: CanvasRenderingContext2D, points: Array<[number, number]>, color: string, width = 2.6, alpha = 0.85) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.shadowColor = color;
  ctx.shadowBlur = 14;
  ctx.beginPath();
  points.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
  ctx.stroke();
  const [ex, ey] = points[points.length - 1];
  ctx.fillStyle = '#ffffff';
  ctx.shadowBlur = 18;
  ctx.beginPath();
  ctx.arc(ex, ey, 4.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** 生成 1080×1440 的年度海报：全部使用当前 report.json，数据更新后自动跟着变。 */
export async function generatePoster(): Promise<{ dataUrl: string; blob: Blob }> {
  const { meta, stats, rankings, honors, quotes, cloud } = report;
  if (typeof document !== 'undefined' && document.fonts?.ready) {
    try { await document.fonts.ready; } catch { /* 字体未就绪时退回系统字体 */ }
  }

  const top3 = rankings.messages.slice(0, 3);
  const [groupImg, ...avatarImgs] = await Promise.all([
    loadImage(asset('media/avatar-group.webp')),
    ...top3.map((p) => loadImage(asset(p.avatar))),
  ]);

  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('浏览器不支持 Canvas，无法生成海报。');

  // ---------- 背景 ----------
  const bg = ctx.createLinearGradient(0, 0, W * 0.8, H);
  bg.addColorStop(0, '#040918');
  bg.addColorStop(0.48, '#071129');
  bg.addColorStop(1, '#0c0e2c');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  glow(ctx, 900, 120, 520, 'rgba(52, 228, 238, 0.24)');
  glow(ctx, 140, 760, 440, 'rgba(120, 86, 255, 0.2)');
  glow(ctx, 960, 1180, 430, 'rgba(255, 86, 204, 0.17)');
  glow(ctx, 380, 1500, 520, 'rgba(40, 132, 255, 0.16)');

  // 细网格
  ctx.save();
  ctx.strokeStyle = 'rgba(125, 165, 255, 0.055)';
  ctx.lineWidth = 1;
  for (let x = 0; x <= W; x += 54) {
    ctx.beginPath(); ctx.moveTo(x + 0.5, 0); ctx.lineTo(x + 0.5, H); ctx.stroke();
  }
  for (let y = 0; y <= H; y += 54) {
    ctx.beginPath(); ctx.moveTo(0, y + 0.5); ctx.lineTo(W, y + 0.5); ctx.stroke();
  }
  ctx.restore();

  // 电路走线
  drawTrace(ctx, [[700, 96], [770, 96], [796, 122], [936, 122], [966, 152], [1036, 152]], '#58f4ea', 2.2, 0.55);
  drawTrace(ctx, [[1014, 226], [960, 226], [934, 252], [852, 252]], '#ff6bd6', 2.4, 0.62);
  drawTrace(ctx, [[30, 402], [86, 402], [118, 434], [196, 434]], '#7d84ff', 2.2, 0.5);
  drawTrace(ctx, [[1024, 692], [978, 692], [950, 720], [896, 720], [870, 746]], '#ff6bd6', 2.2, 0.5);
  drawTrace(ctx, [[40, 936], [92, 936], [122, 906], [122, 828]], '#58f4ea', 2.2, 0.5);
  drawTrace(ctx, [[24, 1296], [80, 1296], [112, 1264], [196, 1264]], '#7d84ff', 2.2, 0.5);

  // ---------- 顶部品牌 ----------
  drawCover(ctx, groupImg, 72, 58, 78, 22, '茶');
  ctx.strokeStyle = 'rgba(150, 205, 255, 0.28)';
  ctx.lineWidth = 1.5;
  roundRect(ctx, 72, 58, 78, 78, 22);
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#f3f8ff';
  ctx.font = `700 30px ${CN_FONT}`;
  ctx.fillText(meta.groupName, 170, 92);
  ctx.fillStyle = '#8ea8ce';
  ctx.font = `500 19px ${CN_FONT}`;
  ctx.fillText(`${meta.year} 年度报告 · ${meta.periodShort}`, 170, 124);

  // 右上角信号徽章
  ctx.save();
  const pillW = 188, pillH = 46, pillX = W - 72 - pillW, pillY = 74;
  roundRect(ctx, pillX, pillY, pillW, pillH, 23);
  ctx.fillStyle = 'rgba(60, 242, 232, 0.08)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(76, 243, 234, 0.34)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  const bars = [10, 16, 22, 28];
  bars.forEach((h, i) => {
    ctx.fillStyle = i === 3 ? '#ff6bd6' : '#4ef3e9';
    roundRect(ctx, pillX + 22 + i * 9, pillY + pillH / 2 + 11 - h, 5, h, 2.5);
    ctx.fill();
  });
  ctx.fillStyle = '#bffcf7';
  ctx.font = `600 20px ${CN_FONT}`;
  ctx.fillText('信号满格', pillX + 78, pillY + 30);
  ctx.restore();

  // ---------- 主标题 ----------
  ctx.fillStyle = '#f4f8ff';
  ctx.font = `900 94px ${CN_FONT}`;
  ctx.fillText('信号满格，', 66, 286);

  const titleGrad = ctx.createLinearGradient(66, 0, 660, 0);
  titleGrad.addColorStop(0, '#4ef3e9');
  titleGrad.addColorStop(0.45, '#64a8ff');
  titleGrad.addColorStop(0.78, '#ac7bff');
  titleGrad.addColorStop(1, '#ff6bd6');
  ctx.save();
  ctx.shadowColor = 'rgba(102, 160, 255, 0.35)';
  ctx.shadowBlur = 28;
  ctx.fillStyle = titleGrad;
  ctx.fillText('茶还热着。', 66, 396);
  ctx.restore();

  const lead = `从 ${meta.periodStart.replaceAll('-', '.')} 到 ${meta.periodEnd.replaceAll('-', '.')}，${stats.activeDays} 个有消息的日子都收在这张图里。`;
  const leadSize = fitFont(ctx, lead, 920, 25, 18, 500, CN_FONT);
  ctx.fillStyle = '#b8cdec';
  ctx.font = `500 ${leadSize}px ${CN_FONT}`;
  ctx.fillText(lead, 72, 450);

  // ---------- 主数据卡片 ----------
  const cardX = 72, cardY = 492, cardW = 936, cardH = 236;
  ctx.save();
  roundRect(ctx, cardX, cardY, cardW, cardH, 28);
  const cardGrad = ctx.createLinearGradient(cardX, cardY, cardX + cardW, cardY + cardH);
  cardGrad.addColorStop(0, 'rgba(12, 28, 66, 0.86)');
  cardGrad.addColorStop(1, 'rgba(11, 18, 54, 0.7)');
  ctx.fillStyle = cardGrad;
  ctx.fill();
  ctx.strokeStyle = 'rgba(130, 172, 255, 0.2)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.restore();

  ctx.fillStyle = '#8ea8ce';
  ctx.font = `500 20px ${CN_FONT}`;
  ctx.fillText('真人发言', 102, 536);

  const totalText = fmt.format(stats.humanMessages);
  ctx.fillStyle = '#ffffff';
  ctx.font = `700 122px ${NUM_FONT}`;
  ctx.fillText(totalText, 94, 656);
  const totalW = ctx.measureText(totalText).width;
  ctx.fillStyle = '#4ef3e9';
  ctx.font = `600 26px ${CN_FONT}`;
  ctx.fillText('条', 94 + totalW + 14, 654);

  ctx.strokeStyle = 'rgba(130, 172, 255, 0.16)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(586, 520);
  ctx.lineTo(586, 700);
  ctx.stroke();

  // 右侧三行统计：先量好「数字 + 单位」整组宽度，再整体右对齐到卡片内边距，避免贴边或越界
  const sideRight = cardX + cardW - 34;
  const sideRows: Array<[string, string, string]> = [
    ['有消息的日子', `${stats.activeDays}`, '天'],
    ['茶馆群友', `${stats.peopleCount}`, '位'],
    ['最热闹的一天', `${stats.hottestDay.count}`, `条 · ${shortDate(stats.hottestDay.date)}`],
  ];
  sideRows.forEach(([label, value, unit], i) => {
    const baseY = 552 + i * 61;
    ctx.textAlign = 'left';
    ctx.fillStyle = '#8ea8ce';
    ctx.font = `500 19px ${CN_FONT}`;
    ctx.fillText(label, 618, baseY);
    const labelW = ctx.measureText(label).width;

    // 单位使用 19px 中文正文字体，必须先切到该字体再测量宽度
    ctx.font = `500 19px ${CN_FONT}`;
    const unitW = ctx.measureText(unit).width;
    const unitX = sideRight - unitW;

    // 数字在「标签右侧」到「单位左侧」之间自适应缩放，超长时兜底不重叠、不越界
    const gap = 10;
    const valueMax = Math.max(72, unitX - gap - (618 + labelW + 20));
    const valueSize = fitFont(ctx, value, valueMax, 36, 24, 700, NUM_FONT);
    ctx.font = `700 ${valueSize}px ${NUM_FONT}`;
    const valueW = ctx.measureText(value).width;

    ctx.fillStyle = '#f2f8ff';
    ctx.fillText(value, unitX - gap - valueW, baseY + 1 + (36 - valueSize) * 0.75);
    ctx.fillStyle = i === 2 ? '#ff88df' : '#6aa8ff';
    ctx.font = `500 19px ${CN_FONT}`;
    ctx.fillText(unit, unitX, baseY);
  });

  // ---------- 年度群友 Top 3 ----------
  ctx.fillStyle = '#9bb4d8';
  ctx.font = `600 20px ${CN_FONT}`;
  ctx.fillText('年度群友', 72, 782);
  ctx.fillStyle = '#657fa8';
  ctx.font = `500 18px ${CN_FONT}`;
  ctx.fillText('发言条数 · 前三位', 176, 782);
  ctx.strokeStyle = 'rgba(130, 172, 255, 0.16)';
  ctx.beginPath();
  ctx.moveTo(334, 775);
  ctx.lineTo(1008, 775);
  ctx.stroke();

  const topMax = Math.max(...top3.map((p) => p.value), 1);
  const gap = 18;
  const memberW = (cardW - gap * 2) / 3;
  top3.forEach((p, i) => {
    const x = 72 + i * (memberW + gap);
    const y = 802;
    ctx.save();
    roundRect(ctx, x, y, memberW, 154, 22);
    ctx.fillStyle = 'rgba(10, 24, 58, 0.72)';
    ctx.fill();
    ctx.strokeStyle = i === 0 ? 'rgba(80, 242, 234, 0.34)' : 'rgba(130, 172, 255, 0.16)';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.restore();

    drawCover(ctx, avatarImgs[i] ?? null, x + 18, y + 22, 64, 50, p.name);
    ctx.strokeStyle = i === 0 ? 'rgba(80, 242, 234, 0.6)' : 'rgba(170, 200, 255, 0.26)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(x + 50, y + 54, 32, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = '#738fb8';
    ctx.font = `700 17px ${NUM_FONT}`;
    ctx.fillText(`0${i + 1}`, x + 18, y + 126);

    ctx.fillStyle = '#f2f8ff';
    const nameSize = fitFont(ctx, p.name, 164, 26, 18, 700, CN_FONT);
    ctx.font = `700 ${nameSize}px ${CN_FONT}`;
    ctx.fillText(p.name, x + 96, y + 48);

    ctx.fillStyle = i === 0 ? '#6ff7ef' : '#a5c2ff';
    ctx.font = `700 32px ${NUM_FONT}`;
    const valText = fmt.format(p.value);
    ctx.fillText(valText, x + 96, y + 86);
    ctx.fillStyle = '#8ea8ce';
    ctx.font = `500 16px ${CN_FONT}`;
    ctx.fillText(`条${p.secondary ? ` · ${p.secondary}` : ''}`, x + 96, y + 110);

    const trackX = x + 18, trackW = memberW - 36, trackY = y + 132;
    roundRect(ctx, trackX, trackY, trackW, 5, 2.5);
    ctx.fillStyle = 'rgba(122, 158, 225, 0.16)';
    ctx.fill();
    roundRect(ctx, trackX, trackY, Math.max(8, (p.value / topMax) * trackW), 5, 2.5);
    const barG = ctx.createLinearGradient(trackX, 0, trackX + trackW, 0);
    barG.addColorStop(0, i === 0 ? '#4ef3e9' : '#6d9cff');
    barG.addColorStop(1, i === 0 ? '#ff6bd6' : '#9d7cff');
    ctx.fillStyle = barG;
    ctx.fill();
  });

  // ---------- 年度高频词 ----------
  ctx.fillStyle = '#9bb4d8';
  ctx.font = `600 20px ${CN_FONT}`;
  ctx.fillText('茶馆词典', 72, 1008);
  ctx.fillStyle = '#657fa8';
  ctx.font = `500 18px ${CN_FONT}`;
  ctx.fillText(`出现次数最多的 ${Math.min(8, cloud.words.length)} 个词`, 176, 1008);
  ctx.strokeStyle = 'rgba(130, 172, 255, 0.16)';
  ctx.beginPath();
  ctx.moveTo(414, 1001);
  ctx.lineTo(1008, 1001);
  ctx.stroke();

  const chips = cloud.words.slice(0, 8);
  let chipX = 72;
  let chipY = 1030;
  chips.forEach((word) => {
    const color = cloud.themes[word.theme]?.color || '#7da7ff';
    const fontForChip = `700 26px ${CN_FONT}`;
    ctx.font = fontForChip;
    const tw = ctx.measureText(word.text).width;
    const countText = `${word.count}`;
    ctx.font = `700 19px ${NUM_FONT}`;
    const cw = ctx.measureText(countText).width;
    const w = tw + cw + 52;
    const h = 54;
    if (chipX + w > 1010) { chipX = 72; chipY += h + 12; }
    roundRect(ctx, chipX, chipY, w, h, 27);
    ctx.fillStyle = `${color}1c`;
    ctx.fill();
    ctx.strokeStyle = `${color}66`;
    ctx.lineWidth = 1.3;
    ctx.stroke();
    ctx.fillStyle = color;
    ctx.font = fontForChip;
    ctx.textBaseline = 'middle';
    ctx.fillText(word.text, chipX + 22, chipY + h / 2 + 1);
    ctx.fillStyle = 'rgba(242, 248, 255, 0.7)';
    ctx.font = `700 19px ${NUM_FONT}`;
    ctx.fillText(countText, chipX + 22 + tw + 9, chipY + h / 2 + 2);
    ctx.textBaseline = 'alphabetic';
    chipX += w + 12;
  });

  // ---------- 名场面与年度头衔 ----------
  const quote = quotes[0];
  const stripY = Math.max(chipY + 92, 1214);
  if (quote) {
    ctx.strokeStyle = 'rgba(130, 172, 255, 0.14)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(72, stripY - 34);
    ctx.lineTo(1008, stripY - 34);
    ctx.stroke();

    ctx.fillStyle = '#7f97bd';
    ctx.font = `600 18px ${CN_FONT}`;
    ctx.fillText('被反复接住的一句话', 72, stripY - 6);

    ctx.fillStyle = '#eaf3ff';
    const qFont = fitFont(ctx, `“${quote.text}”`, 650, 29, 20, 600, CN_FONT);
    ctx.font = `600 ${qFont}px ${CN_FONT}`;
    ctx.fillText(`“${quote.text}”`, 72, stripY + 36);

    ctx.textAlign = 'right';
    ctx.fillStyle = '#8ea8ce';
    ctx.font = `500 19px ${CN_FONT}`;
    ctx.fillText(`${quote.name} · 被回复 ${quote.replyCount} 次`, 1008, stripY + 34);
    ctx.textAlign = 'left';
  }

  // 头衔小标
  const honorLine = honors.slice(0, 4).map((h) => `${h.label} ${h.name}`).join('   /   ');
  ctx.fillStyle = '#738fb8';
  const honorText = fitFont(ctx, honorLine, 936, 18, 13, 500, CN_FONT);
  ctx.font = `500 ${honorText}px ${CN_FONT}`;
  ctx.fillText(honorLine, 72, 1304);

  // ---------- 页脚 ----------
  ctx.strokeStyle = 'rgba(130, 172, 255, 0.18)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(72, 1330);
  ctx.lineTo(1008, 1330);
  ctx.stroke();

  ctx.fillStyle = '#8ea8ce';
  ctx.font = `500 19px ${CN_FONT}`;
  ctx.fillText(`统计区间 ${meta.periodStart.replaceAll('-', '.')} — ${meta.periodEnd.replaceAll('-', '.')}（北京时间）`, 72, 1370);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#6ff7ef';
  ctx.font = `600 19px ${CN_FONT}`;
  ctx.fillText(`${meta.groupName} · ${meta.year}`, 1008, 1370);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#566f97';
  ctx.font = `500 16px ${CN_FONT}`;
  ctx.fillText(`信号满格 · 一壶 ${meta.year}`, 72, 1400);
  ctx.textAlign = 'right';
  ctx.fillText('年度海报', 1008, 1400);
  ctx.textAlign = 'left';

  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('海报导出失败，请重试。'))), 'image/png');
  });
  return { dataUrl: canvas.toDataURL('image/png'), blob };
}
