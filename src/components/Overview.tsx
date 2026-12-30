import { useCountUp, useInView } from '../hooks';
import { fmt, report } from '../lib/report';
import { ChapterMark } from './ChapterMark';
import MonthStory from './MonthStory';

export default function Overview() {
  const { stats, meta } = report;
  const { ref, inView } = useInView<HTMLElement>({ threshold: 0.22 });
  const total = useCountUp(stats.humanMessages, inView, 3200);
  const days = useCountUp(stats.calendarDays, inView, 1300);
  const activeDays = useCountUp(stats.activeDays, inView, 1500);
  const peopleCount = useCountUp(stats.peopleCount, inView, 1200);
  // 平均发言带一位小数：先按「十分之一」整数滚动，展示时再除回去
  const avgTenths = useCountUp(Math.round(stats.avgPerActiveDay * 10), inView, 1600);

  return (
    <>
    <section id="overview" ref={ref} className={`overview section ${inView ? 'is-inview' : ''}`}>
      <div className="container">
        <div className="overview-top">
          <ChapterMark index="01" label="这一年的分量" />
          <h2 className="overview-heading">
            一个人的群聊是消息，<br />
            <span className="soft-text">一群人的群聊，是这一年。</span>
          </h2>
          <p className="overview-lead">
            从 {meta.periodStart.replaceAll('-', '.')} 到 {meta.periodEnd.replaceAll('-', '.')}，共 {stats.calendarDays} 个自然日，有 {stats.activeDays} 天茶馆亮着灯。
            {stats.hottestMonth.label}最热闹，占了这一年 {stats.hottestMonth.share}% 的发言。
          </p>
        </div>

        <div className="mega-stat">
          <div className="mega-number-wrap">
            <span className="mega-number gradient-text" aria-label={`${fmt.format(stats.humanMessages)} 条真人发言`}>
              {fmt.format(total)}
            </span>
            <div className="mega-side">
              <span className="mega-unit">句真人发言</span>
              <span className="mega-sub">不含系统消息与群管家</span>
            </div>
          </div>

          <div className="overview-ledger">
            <div className="ledger-row">
              <div className="ledger-value"><span>{days}</span><small>天</small></div>
              <div className="ledger-label"><strong>时间跨度</strong><span>{meta.periodShort}</span></div>
            </div>
            <div className="ledger-row">
              <div className="ledger-value"><span>{activeDays}</span><small>天</small></div>
              <div className="ledger-label"><strong>有人说话</strong><span>{stats.quietDays} 天没人冒泡，茶馆偶尔打烊</span></div>
            </div>
            <div className="ledger-row">
              <div className="ledger-value"><span>{peopleCount}</span><small>位</small></div>
              <div className="ledger-label"><strong>群友</strong><span>人均发言 {Math.round(stats.humanMessages / stats.peopleCount)} 条</span></div>
            </div>
            <div className="ledger-row">
              <div className="ledger-value"><span>{(avgTenths / 10).toFixed(1)}</span><small>条</small></div>
              <div className="ledger-label"><strong>每个活跃日</strong><span>平均每天有这么多句</span></div>
            </div>
          </div>
        </div>

      </div>
    </section>
    <MonthStory />
    </>
  );
}
