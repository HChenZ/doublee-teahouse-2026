import { useEffect, useMemo, useRef } from 'react';
import { usePinnedProgress, usePrefersReducedMotion } from '../hooks';
import { cnDate, fmt, report } from '../lib/report';

const TONES = [
  { a: '#4ef3e9', b: '#3b9cff' },
  { a: '#8b7dff', b: '#5c9dff' },
  { a: '#ff6bd6', b: '#a06bff' },
  { a: '#ffb35c', b: '#ff6b9f' },
];

/** 随滚动钉住的逐月叙事：进度条走到哪，舞台就换到哪个月。 */
export default function MonthStory() {
  const { monthly, calendar, stats } = report;
  const n = monthly.length;
  const { ref, progress } = usePinnedProgress<HTMLDivElement>();
  const reduced = usePrefersReducedMotion();
  const stepsRef = useRef<Array<HTMLLIElement | null>>([]);
  const active = Math.min(n - 1, Math.max(0, Math.floor(progress * n)));

  // 12 个月在窄屏会横向溢出：让当前月份标签始终滚到可视区域中间
  useEffect(() => {
    const tab = stepsRef.current[active];
    const list = tab?.parentElement;
    if (!tab || !list || list.scrollWidth <= list.clientWidth) return;
    const tabRect = tab.getBoundingClientRect();
    const listRect = list.getBoundingClientRect();
    if (tabRect.left < listRect.left + 8 || tabRect.right > listRect.right - 8) {
      list.scrollBy({
        left: tabRect.left - listRect.left - (listRect.width - tabRect.width) / 2,
        behavior: reduced ? 'auto' : 'smooth',
      });
    }
  }, [active, reduced]);

  const months = useMemo(() => {
    const maxCount = Math.max(...monthly.map((m) => m.count), 1);
    const ranked = [...monthly].sort((a, b) => b.count - a.count);
    return monthly.map((m, i) => {
      const days = calendar.days.filter((d) => d.inRange && d.date.startsWith(m.key));
      const activeDays = days.filter((d) => (d.count || 0) > 0).length;
      const peak = days.reduce<{ date: string; count: number } | null>((best, d) => {
        if (!best || (d.count || 0) > best.count) return { date: d.date, count: d.count || 0 };
        return best;
      }, null);
      const rank = ranked.findIndex((r) => r.key === m.key);
      let kicker = '逐月展开';
      let title = `${m.label}，茶馆照常营业。`;
      let tone = TONES[i % TONES.length];
      if (rank === 0) {
        kicker = '热度峰值';
        title = `${m.label}，茶馆最热闹的一个月。`;
        tone = TONES[2];
      } else if (i === 0) {
        kicker = '故事开篇';
        title = `一切，从 ${m.label} 开始。`;
        tone = TONES[0];
      } else if (rank === ranked.length - 1) {
        kicker = '安静一隅';
        title = `${m.label}，慢一点的茶馆。`;
        tone = TONES[1];
      } else {
        kicker = '平稳推进';
        title = `${m.label}，不紧不慢地聊着。`;
        tone = TONES[1];
      }
      const avg = activeDays ? (m.count / activeDays).toFixed(1) : '0';
      return {
        ...m, index: i, days: activeDays, peak, kicker, title, tone, rank,
        height: Math.max(12, Math.round((m.count / maxCount) * 100)),
        avg,
      };
    });
  }, [monthly, calendar.days]);

  if (n < 2) return null;
  const current = months[active];
  const step = n <= 4 ? 78 : 48;
  const totalHeight = 100 + (n - 1) * step;

  return (
    <div
      ref={ref}
      className="month-story"
      style={{ height: `${totalHeight}vh`, ['--accent' as string]: current.tone.a, ['--accent-b' as string]: current.tone.b }}
      aria-label="逐月滚动叙事"
    >
      <div className="month-stage">
        <div className="month-stage-bg" aria-hidden="true">
          <span className="month-watermark" key={current.key}>{String(current.index + 1).padStart(2, '0')}</span>
          <div className="month-aurora" />
          <div className="month-grid" />
        </div>

        <div className="container month-stage-inner">
          <div className="month-stage-top">
            <span className="story-kicker"><i aria-hidden="true" /> 逐月信号</span>
            <ol className="story-steps" aria-label={`当前为 ${current.label}，共 ${n} 个月`}>
              {months.map((m, i) => (
                <li
                  key={m.key}
                  ref={(el) => { stepsRef.current[i] = el; }}
                  className={i === active ? 'is-active' : i < active ? 'is-past' : ''}
                >
                  <span>{m.label.replace(' ', '')}</span>
                </li>
              ))}
            </ol>
          </div>

          <div className="month-stage-body">
            <div className="month-copy" key={current.key}>
              <p className="month-kicker"><span>{String(current.index + 1).padStart(2, '0')}</span>{current.kicker}</p>
              <h3>{current.title}</h3>
              <p className="month-desc">
                这个月，茶馆里一共冒出 <strong>{fmt.format(current.count)}</strong> 条消息，占全年的 {current.share}%。
                平均每个活跃日 {current.avg} 条，{current.peak ? `最热闹的是 ${cnDate(current.peak.date)}（${current.peak.count} 条）` : '安安静静'}。
              </p>
              <dl className="month-metrics">
                <div>
                  <dt>发言</dt>
                  <dd>{fmt.format(current.count)}<small> 条</small></dd>
                </div>
                <div>
                  <dt>活跃</dt>
                  <dd>{current.days}<small> 天</small></dd>
                </div>
                <div>
                  <dt>占比</dt>
                  <dd>{current.share}<small>%</small></dd>
                </div>
              </dl>
            </div>

            <div className="month-plot" aria-hidden="true">
              <div className="month-plot-halo" />
              <div className="month-bars">
                {months.map((m, i) => (
                  <div key={m.key} className={`month-col ${i === active ? 'is-active' : ''}`}>
                    <span className="month-col-value">{fmt.format(m.count)}</span>
                    <div className="month-col-track">
                      <div className="month-col-fill" style={{ height: `${m.height}%`, ['--delay' as string]: `${i * 70}ms` }}>
                        <i />
                      </div>
                    </div>
                    <span className="month-col-label">{m.label.replace(' ', '')}</span>
                  </div>
                ))}
              </div>
              <p className="month-plot-peak">
                <span>这一年的峰值</span>
                <strong>{cnDate(stats.hottestDay.date)} · {stats.hottestDay.count} 条</strong>
              </p>
            </div>
          </div>

          <div className="month-stage-foot">
            <div className="story-progress" aria-hidden="true">
              <span style={{ transform: `scaleX(${Math.min(1, Math.max(0, progress))})` }} />
            </div>
            <span className="story-counter">{String(active + 1).padStart(2, '0')} / {String(n).padStart(2, '0')}</span>
          </div>
          <span className="sr-only">当前月份 {current.label}，{current.count} 条消息，统计区间 {report.meta.periodLabel}</span>
        </div>
      </div>
    </div>
  );
}
