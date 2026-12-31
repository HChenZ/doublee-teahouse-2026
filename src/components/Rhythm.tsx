import { useMemo, useState } from 'react';
import { useInView, useMediaQuery } from '../hooks';
import { cnDate, fmt, report, weekdayCn } from '../lib/report';
import { ChapterMark } from './ChapterMark';

const WEEKDAYS = ['一', '二', '三', '四', '五', '六', '日'];

interface HeatSegment {
  key: string;
  start: number;
  end: number;
}

function CalendarHeatmap({ active }: { active: boolean }) {
  const { calendar, stats, meta } = report;
  const [selected, setSelected] = useState(stats.hottestDay.date);
  const selectedDay = calendar.days.find((d) => d.date === selected);
  const compact = useMediaQuery('(max-width: 720px)');
  const weeks = calendar.weeks;

  // 全年 52 周在单行里会小到看不清，按行拆成若干段：
  // 桌面 / 平板两行（各约半年），手机三行（每行约四个月），每段重新从周一开始。
  const segments = useMemo<HeatSegment[]>(() => {
    const count = weeks <= 16 ? 1 : compact ? (weeks > 30 ? 3 : 2) : 2;
    const base = Math.floor(weeks / count);
    const rem = weeks % count;
    const out: HeatSegment[] = [];
    let cursor = 0;
    for (let i = 0; i < count; i++) {
      const len = base + (i < rem ? 1 : 0);
      if (len <= 0) continue;
      out.push({ key: `heat-seg-${i}`, start: cursor, end: cursor + len - 1 });
      cursor += len;
    }
    return out;
  }, [weeks, compact]);

  // 每个月只在它天数最多的那一段标一次，避免跨行的月份重复或挤在行尾
  const segmentMonths = useMemo(() => {
    const monthDays = new Map<number, typeof calendar.days>();
    for (const d of calendar.days) {
      if (!d.inRange) continue;
      const list = monthDays.get(d.month);
      if (list) list.push(d);
      else monthDays.set(d.month, [d]);
    }
    return segments.map((seg, si) => {
      const labels: Array<{ month: number; col: number; span: number }> = [];
      for (const [month, days] of [...monthDays.entries()].sort((a, b) => a[0] - b[0])) {
        const dayCounts = segments.map((s) => days.filter((d) => d.week >= s.start && d.week <= s.end).length);
        let owner = 0;
        dayCounts.forEach((c, i) => { if (c > dayCounts[owner]) owner = i; });
        if (owner !== si) continue;
        const inSeg = days.filter((d) => d.week >= seg.start && d.week <= seg.end);
        const firstWeek = Math.min(...inSeg.map((d) => d.week));
        labels.push({ month, col: firstWeek - seg.start + 1, span: Math.min(3, seg.end - firstWeek + 1) });
      }
      return labels;
    });
  }, [calendar.days, segments]);

  const inRangeDays = calendar.days.filter((d) => d.inRange);
  const firstMonth = inRangeDays[0]?.month ?? 1;
  const lastMonth = inRangeDays[inRangeDays.length - 1]?.month ?? 12;
  const heatLabel = `${meta.year} 年 ${firstMonth} 月至 ${lastMonth} 月每日发言热力图`;
  // 跨年并入日（默认 1 月 1 日）的详情需要说明这部分消息来自上一年 12-31
  const isMergedDay = stats.mergedYearEndMessages > 0 && selected === stats.mergedYearEndTargetDate;

  return (
    <div className="calendar-card">
      <div className="calendar-meta">
        <span>{meta.year} 年 · {calendar.firstDay.slice(5).replace('-', '.')} — {calendar.lastDay.slice(5).replace('-', '.')}</span>
        <span className="legend"><i>少</i><b className="lg lg1" /><b className="lg lg2" /><b className="lg lg3" /><b className="lg lg4" /><b className="lg lg5" /><i>多</i></span>
      </div>

      <div className="heatmap-stack" role="group" aria-label={heatLabel}>
        {segments.map((seg, si) => {
          const segWeeks = seg.end - seg.start + 1;
          const cells = calendar.days.filter((d) => d.week >= seg.start && d.week <= seg.end);
          return (
            <div className="heatmap" key={seg.key}>
              <div className="heatmap-weekdays" aria-hidden="true">
                {WEEKDAYS.map((w, i) => <span key={w} className={i % 2 === 0 ? '' : 'is-muted'}>{w}</span>)}
              </div>
              <div className="heatmap-main">
                <div className="heatmap-months" style={{ gridTemplateColumns: `repeat(${segWeeks}, minmax(0, 1fr))` }} aria-hidden="true">
                  {segmentMonths[si].map((m) => (
                    <span key={m.month} style={{ gridColumn: `${m.col} / span ${m.span}` }}>{m.month} 月</span>
                  ))}
                </div>
                <div className="heatmap-grid" style={{ gridTemplateColumns: `repeat(${segWeeks}, minmax(0, 1fr))` }}>
                  {cells.map((d, i) => {
                    if (!d.inRange) return <span key={d.date} className="heat-cell is-out" style={{ gridColumn: d.week - seg.start + 1, gridRow: d.dow + 1 }} aria-hidden="true" />;
                    const isSelected = d.date === selected;
                    return (
                      <button
                        key={d.date}
                        type="button"
                        tabIndex={d.date === stats.hottestDay.date ? 0 : -1}
                        className={`heat-cell level-${d.level} ${isSelected ? 'is-selected' : ''} ${d.date === stats.hottestDay.date ? 'is-hottest' : ''}`}
                        style={{ gridColumn: d.week - seg.start + 1, gridRow: d.dow + 1, ['--i' as string]: i }}
                        aria-label={`${cnDate(d.date)} ${weekdayCn(d.date)}，${d.count} 条消息`}
                        aria-pressed={isSelected}
                        onMouseEnter={() => setSelected(d.date)}
                        onFocus={() => setSelected(d.date)}
                        onClick={() => setSelected(d.date)}
                      >
                        {d.date === stats.hottestDay.date && <i aria-hidden="true" />}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="heat-detail" aria-live="polite">
        <div className="heat-detail-date">
          <span>{selectedDay ? cnDate(selectedDay.date) : cnDate(selected)}</span>
          <span>{weekdayCn(selectedDay?.date || selected)}</span>
        </div>
        <div className="heat-detail-count">
          <strong>{selectedDay?.count ?? 0}</strong>
          <span>条消息</span>
        </div>
        <div className="heat-detail-note">
          {isMergedDay
            ? `其中 ${fmt.format(stats.mergedYearEndMessages)} 条来自并入的 ${stats.mergedYearEndSourceDate} 真人发言。`
            : (selected === stats.hottestDay.date ? '这是这一年里最热闹的一天。' : (selectedDay?.count === 0 ? '这一天，茶馆没有开张。' : (selectedDay?.count || 0) >= 100 ? '破百的一天，茶馆相当热闹。' : '普通的一天，也有人来坐坐。'))}
        </div>
      </div>
    </div>
  );
}

const CN_NUM = ['零', '一', '二', '三', '四', '五', '六', '七', '八', '九', '十', '十一', '十二'];
function hourPrefix(hour: number): string {
  if (hour < 5) return '凌晨';
  if (hour < 8) return '清晨';
  if (hour < 12) return '上午';
  if (hour === 12) return '正午';
  if (hour < 18) return '下午';
  if (hour < 20) return '傍晚';
  if (hour < 23) return '晚上';
  return '深夜';
}
function hourTag(hour: number): string {
  if (hour >= 17 && hour <= 19) return '茶馆的晚高峰';
  if (hour >= 11 && hour <= 13) return '茶馆的午间高峰';
  if (hour >= 20 && hour <= 22) return '茶馆的夜间高峰';
  if (hour < 5) return '深夜的茶馆';
  if (hour < 11) return '上午的茶馆';
  return '午后的茶馆';
}

function HourClock({ active }: { active: boolean }) {
  const { hourly } = report;
  const sortedHours = [...hourly].sort((a, b) => b.count - a.count || a.hour - b.hour);
  const peak = sortedHours[0];
  const second = sortedHours[1];
  const [selectedHour, setSelectedHour] = useState(peak.hour);
  const selected = hourly.find((h) => h.hour === selectedHour) || hourly[0];
  const maxCount = Math.max(...hourly.map((h) => h.count), 1);
  const cx = 320, cy = 320, innerR = 160, maxLen = 112, labelR = 303, tickR = 284;
  const peakHour = peak.hour;
  const secondHour = second?.count > 0 ? second.hour : -1;

  const polar = (deg: number, r: number) => {
    const a = ((deg - 90) * Math.PI) / 180;
    return [cx + r * Math.cos(a), cy + r * Math.sin(a)] as const;
  };
  const peakHours = useMemo(() => [...hourly].filter((h) => h.count > 0).sort((a, b) => b.count - a.count || a.hour - b.hour).slice(0, 3), [hourly]);
  const nightHoursQuiet = hourly.filter((h) => h.hour >= 2 && h.hour <= 7).every((h) => h.count === 0);
  const fmtHour = (h: number) => `${String(h).padStart(2, '0')}:00`;

  return (
    <div className="clock-layout">
      <div className="clock-copy">
        <p className="block-kicker"><span>02.2</span> 茶馆的生物钟</p>
        <h3>{hourPrefix(peakHour)}{CN_NUM[peakHour % 12 === 0 ? 12 : peakHour % 12]}点，<br /><span className="gradient-text">{hourTag(peakHour)}。</span></h3>
        <p className="clock-lead">
          {fmtHour(peakHour)} 是茶馆最热闹的时刻，共 {peak.count} 条消息{second && second.count > 0 ? `；${fmtHour(second.hour)} 的 ${second.count} 条紧随其后` : ''}。
          {nightHoursQuiet ? ' 凌晨 2 点到 7 点，茶馆安静得像断了电。' : ' 每个小时，都有人来坐坐。'}
        </p>
        <div className="peak-list">
          {peakHours.map((h, i) => (
            <button
              key={h.hour}
              type="button"
              className={`peak-row ${selectedHour === h.hour ? 'is-active' : ''}`}
              onClick={() => setSelectedHour(h.hour)}
              onMouseEnter={() => setSelectedHour(h.hour)}
            >
              <span className="peak-rank">0{i + 1}</span>
              <span className="peak-time">{String(h.hour).padStart(2, '0')}:00</span>
              <span className="peak-bar"><i style={{ width: `${Math.max(8, (h.count / maxCount) * 100)}%` }} /></span>
              <span className="peak-count">{h.count} 条</span>
            </button>
          ))}
        </div>
        <p className="clock-hint">把鼠标停在表盘上，或者点一下，看每个小时的茶馆。</p>
      </div>

      <div className="clock-visual">
        <div className="clock-glow" aria-hidden="true" />
        <svg className="clock-svg" viewBox="0 0 640 640" role="group" aria-label="24 小时发言分布表盘，可悬停或点按查看每个小时">
          <defs>
            <linearGradient id="hourGrad" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#58f4ea" />
              <stop offset="48%" stopColor="#6e9cff" />
              <stop offset="100%" stopColor="#ff6bd8" />
            </linearGradient>
            <radialGradient id="clockCenterGlow">
              <stop offset="0%" stopColor="#1e85c8" stopOpacity="0.28" />
              <stop offset="55%" stopColor="#5e58e8" stopOpacity="0.1" />
              <stop offset="100%" stopColor="#050b1c" stopOpacity="0" />
            </radialGradient>
            <filter id="barGlow" x="-80%" y="-80%" width="260%" height="260%">
              <feGaussianBlur stdDeviation="5" result="blur" />
              <feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge>
            </filter>
          </defs>

          <circle cx={cx} cy={cy} r="205" fill="url(#clockCenterGlow)" />
          <circle cx={cx} cy={cy} r="130" fill="none" stroke="rgba(130,170,235,.12)" strokeWidth="1" strokeDasharray="2 7" />
          <circle cx={cx} cy={cy} r={innerR} fill="none" stroke="rgba(130,177,255,.22)" strokeWidth="1" />
          <circle cx={cx} cy={cy} r={tickR} fill="none" stroke="rgba(130,177,255,.12)" strokeWidth="1" strokeDasharray="1 5" />

          {hourly.map((h) => {
            const deg = h.hour * 15;
            const ratio = h.count / maxCount;
            const len = h.count > 0 ? 9 + ratio * maxLen : 0;
            const [x1, y1] = polar(deg, innerR);
            const [x2, y2] = polar(deg, innerR + len);
            const [lx, ly] = polar(deg, labelR);
            const [tx, ty] = polar(deg, tickR);
            const [hx1, hy1] = polar(deg, 96);
            const [hx2, hy2] = polar(deg, tickR + 18);
            const [dotX, dotY] = polar(deg, tickR);
            const isSelected = selectedHour === h.hour;
            const isPeak = h.hour === peakHour || h.hour === secondHour;
            return (
              <g
                key={h.hour}
                className={`hour-group ${isSelected ? 'is-selected' : ''} ${isPeak ? 'is-peak' : ''} ${h.count === 0 ? 'is-empty' : ''}`}
                role="button"
                tabIndex={0}
                aria-label={`${String(h.hour).padStart(2, '0')}:00，${h.count} 条消息${h.topSpeaker ? `，最活跃 ${h.topSpeaker}` : ''}`}
                aria-pressed={isSelected}
                onMouseEnter={() => setSelectedHour(h.hour)}
                onFocus={() => setSelectedHour(h.hour)}
                onClick={() => setSelectedHour(h.hour)}
                onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setSelectedHour(h.hour); } }}
              >
                <circle cx={dotX} cy={dotY} r="2.2" className="hour-tick" />
                <line x1={tx} y1={ty} x2={tx + (tx - cx) * 0.015} y2={ty + (ty - cy) * 0.015} className="hour-outer-tick" />
                {h.count > 0 ? (
                  <line
                    x1={x1} y1={y1} x2={x2} y2={y2}
                    className="hour-bar"
                    style={{ ['--ratio' as string]: ratio, ['--delay' as string]: `${h.hour * 22}ms` }}
                    filter={isSelected || isPeak ? 'url(#barGlow)' : undefined}
                  />
                ) : (
                  <circle cx={x1} cy={y1} r="2.4" className="hour-zero" />
                )}
                <text x={lx} y={ly} textAnchor="middle" dominantBaseline="central" className={`hour-label ${isPeak ? 'is-peak-label' : ''} ${h.count === 0 ? 'is-empty-label' : ''}`}>
                  {String(h.hour).padStart(2, '0')}
                </text>
                <line x1={hx1} y1={hy1} x2={hx2} y2={hy2} stroke="transparent" strokeWidth="30" className="hour-hit" />
              </g>
            );
          })}

          <text x={cx} y={cy - 34} textAnchor="middle" className="clock-time">
            {String(selected.hour).padStart(2, '0')}:00
          </text>
          <text x={cx} y={cy + 12} textAnchor="middle" className="clock-count">
            {selected.count > 0 ? `${selected.count} 条消息` : '茶馆打烊中'}
          </text>
          <line x1={cx - 24} y1={cy + 28} x2={cx + 24} y2={cy + 28} stroke="rgba(92,244,234,.55)" strokeWidth="1" />
          <text x={cx} y={cy + 51} textAnchor="middle" className="clock-speaker">
            {selected.topSpeaker ? `最活跃 · ${selected.topSpeaker}（${selected.topSpeakerCount} 条）` : '这个点，大家都睡了'}
          </text>
        </svg>
      </div>
    </div>
  );
}

export default function Rhythm() {
  const { stats, monthly } = report;
  const { ref, inView } = useInView<HTMLElement>({ threshold: 0.1 });
  const maxMonth = Math.max(...monthly.map((m) => m.count), 1);

  return (
    <section id="rhythm" ref={ref} className={`rhythm section ${inView ? 'is-inview' : ''}`}>
      <div className="container">
        <div className="calendar-layout">
          <div className="calendar-copy">
            <ChapterMark index="02" label="茶馆的节律" />
            <h2>{stats.activeDays} 天，<br /><span className="soft-text">茶馆亮着灯。</span></h2>
            <p className="section-lead">
              {stats.calendarDays} 个自然日里，有 {stats.activeDays} 天出现了新消息，另外 {stats.quietDays} 天安安静静。
              {stats.hottestMonth.label}最热闹，{fmt.format(stats.hottestMonth.count)} 条消息占了全年的 {stats.hottestMonth.share}%。
            </p>

            <div className="monthly-bars" aria-label="各月发言数量">
              {monthly.map((m) => (
                <div key={m.key} className={`month-row ${m.key === stats.hottestMonth.key ? 'is-hot' : ''}`}>
                  <span className="month-label">{m.label}</span>
                  <span className="month-track"><i style={{ ['--w' as string]: `${(m.count / maxMonth) * 100}%` }} /></span>
                  <span className="month-value">{fmt.format(m.count)}<small> 条 · {m.share}%</small></span>
                </div>
              ))}
            </div>

            <ul className="fact-list">
              <li>
                <span>最热闹的一天</span>
                <strong>{cnDate(stats.hottestDay.date)} <small>{stats.hottestDay.weekday}</small></strong>
                <b>{fmt.format(stats.hottestDay.count)} 条</b>
              </li>
              <li>
                <span>最热闹的月份</span>
                <strong>{stats.hottestMonth.label}</strong>
                <b>{fmt.format(stats.hottestMonth.count)} 条 · 占 {stats.hottestMonth.share}%</b>
              </li>
            </ul>
          </div>

          <div className="calendar-visual">
            <CalendarHeatmap active={inView} />
          </div>
        </div>

        <div className="section-divider" aria-hidden="true"><span /></div>

        <HourClock active={inView} />
      </div>
    </section>
  );
}
