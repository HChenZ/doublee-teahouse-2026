import { useEffect, useMemo, useRef, useState } from 'react';
import type { KeyboardEvent } from 'react';
import { useInView, usePinnedProgress, usePrefersReducedMotion } from '../hooks';
import { asset, fmt, report } from '../lib/report';
import type { NetworkEdge, NetworkNode, RankingKey } from '../lib/types';
import Avatar from './Avatar';
import { ChapterMark } from './ChapterMark';

interface MetricDef {
  key: RankingKey;
  tab: string;
  title: string;
  desc: string;
  unit: string;
  format: (n: number) => string;
  note: string;
  tone: { a: string; b: string };
}

const METRICS: MetricDef[] = [
  { key: 'messages', tab: '发言', title: '发言榜', desc: '在茶馆里，发言条数最多的人。每一条消息，都是一次开口。', unit: '条', format: (n) => `${fmt.format(n)} 条`, note: '多聊几句，名字就往上走一点。', tone: { a: '#4ef3e9', b: '#3b9cff' } },
  { key: 'chars', tab: '字数', title: '话量榜', desc: '去掉链接和图片占位后，谁贡献的总字数最多？右侧小字是每条平均字数。', unit: '字', format: (n) => `${fmt.format(n)} 字`, note: '字多不代表话多，但一定很认真。', tone: { a: '#5aa8ff', b: '#6e7dff' } },
  { key: 'stickers', tab: '表情包', title: '表情包榜', desc: '不用打字，一个表情包就能把话接住。这里数的是发出的表情包个数。', unit: '个', format: (n) => `${n} 个`, note: '表情包是茶馆的通用语言。', tone: { a: '#ff6bd6', b: '#a06bff' } },
  { key: 'repliesReceived', tab: '被回复', title: '人气榜', desc: '被其他群友直接回复的次数。被接住的话越多，越像茶馆里的“群宠”。', unit: '次', format: (n) => `${n} 次`, note: '被回复，是“我在听”的另一种说法。', tone: { a: '#b08cff', b: '#ff86df' } },
  { key: 'night', tab: '守夜', title: '守夜榜', desc: '23:00 到次日 05:59 之间的发言。夜越深，话越多。', unit: '条', format: (n) => `${n} 条`, note: '熬夜不好，但深夜的茶馆确实热闹。', tone: { a: '#7f9cff', b: '#4b6bff' } },
  { key: 'activeDays', tab: '出勤', title: '出勤榜', desc: '有发言的天数。坚持每天来茶馆坐坐，也是一种本事。', unit: '天', format: (n) => `${n} 天`, note: '茶馆开门的日子里，总能见到他们。', tone: { a: '#ffb35c', b: '#ff6b9f' } },
];

/** 随滚动钉住的多维榜单：滚到哪一段，舞台就换成哪一个维度。 */
function Rankings() {
  const n = METRICS.length;
  const { ref, progress } = usePinnedProgress<HTMLDivElement>();
  const reduced = usePrefersReducedMotion();
  const tabsRef = useRef<Array<HTMLButtonElement | null>>([]);
  const activeIndex = Math.min(n - 1, Math.max(0, Math.floor(progress * n)));
  const metric = METRICS[activeIndex];
  const items = report.rankings[metric.key];
  const max = Math.max(...items.map((i) => i.value), 1);
  const step = 64;
  const totalHeight = 100 + (n - 1) * step;

  // 点击 / 键盘切换：直接滚到对应维度的区间中部，让滚动进度与选中项保持同步
  const jumpTo = (index: number) => {
    const el = ref.current;
    if (!el) return;
    const total = el.offsetHeight - window.innerHeight;
    if (total <= 0) return;
    const top = window.scrollY + el.getBoundingClientRect().top + total * ((index + 0.5) / n);
    window.scrollTo({ top: Math.max(0, top), behavior: reduced ? 'auto' : 'smooth' });
  };

  // 窄屏下标签横向滚动，保证当前维度始终露在可视区域内
  useEffect(() => {
    const tab = tabsRef.current[activeIndex];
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
  }, [activeIndex, reduced]);

  const onTabKeyDown = (e: KeyboardEvent<HTMLButtonElement>, index: number) => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft' && e.key !== 'Home' && e.key !== 'End') return;
    e.preventDefault();
    let next = index;
    if (e.key === 'ArrowRight') next = (index + 1) % n;
    if (e.key === 'ArrowLeft') next = (index - 1 + n) % n;
    if (e.key === 'Home') next = 0;
    if (e.key === 'End') next = n - 1;
    tabsRef.current[next]?.focus();
    jumpTo(next);
  };

  return (
    <div
      ref={ref}
      className="ranking-story"
      style={{
        height: `${totalHeight}vh`,
        ['--accent' as string]: metric.tone.a,
        ['--accent-b' as string]: metric.tone.b,
      }}
      aria-label="多维榜单滚动切换"
    >
      <div className="ranking-stage">
        <div className="ranking-stage-bg" aria-hidden="true">
          <span className="ranking-stage-glow" />
        </div>

        <div className="container ranking-stage-inner">
          <div className="ranking-console">
            <div className="ranking-stage-top">
              <span className="story-kicker"><i aria-hidden="true" /> 多维榜单</span>
              <div className="ranking-tabs" role="tablist" aria-label="排行榜维度">
                {METRICS.map((m, i) => (
                  <button
                    key={m.key}
                    ref={(el) => { tabsRef.current[i] = el; }}
                    type="button"
                    role="tab"
                    id={`rank-tab-${m.key}`}
                    aria-selected={activeIndex === i}
                    aria-controls="rank-panel"
                    tabIndex={activeIndex === i ? 0 : -1}
                    className={`rank-tab ${activeIndex === i ? 'is-active' : ''}`}
                    onClick={() => jumpTo(i)}
                    onKeyDown={(e) => onTabKeyDown(e, i)}
                  >
                    <span className="rank-tab-dot" aria-hidden="true" />
                    {m.tab}
                  </button>
                ))}
              </div>
            </div>

            <div className="ranking-body" role="tabpanel" id="rank-panel" aria-labelledby={`rank-tab-${metric.key}`} key={metric.key}>
              <aside className="ranking-side">
                <p className="ranking-eyebrow">{metric.title} · 前 {items.length} 位</p>
                <h3>{metric.title === '发言榜' ? '谁最爱接话？' : metric.title === '表情包榜' ? '谁的表情包最多？' : metric.title === '出勤榜' ? '谁最常来坐坐？' : metric.title === '人气榜' ? '谁最常被接话？' : metric.title === '守夜榜' ? '谁在深夜营业？' : '谁的话最长？'}</h3>
                <p className="ranking-desc">{metric.desc}</p>

                <div className="ranking-leader">
                  <span className="leader-label">当前第一</span>
                  <div className="leader-main">
                    <span className="leader-avatar"><Avatar src={items[0]?.avatar} name={items[0]?.name || ''} /></span>
                    <div>
                      <strong>{items[0]?.name}</strong>
                      <span>{metric.note}</span>
                    </div>
                  </div>
                  <div className="leader-value">{items[0] ? metric.format(items[0].value) : '—'}</div>
                </div>
                <p className="ranking-footnote">点击上方维度，榜单会重新洗牌。</p>
              </aside>

              <div className="ranking-list-wrap">
                <ol className="rank-list">
                  {items.map((item, i) => {
                    const width = Math.max(4, (item.value / max) * 100);
                    return (
                      <li key={item.id} className={`rank-row ${i === 0 ? 'is-first' : ''}`} style={{ ['--i' as string]: i }}>
                        <span className="rank-no">{String(i + 1).padStart(2, '0')}</span>
                        <span className="rank-avatar"><Avatar src={item.avatar} name={item.name} /></span>
                        <div className="rank-main">
                          <div className="rank-line">
                            <strong className="rank-name">{item.name}</strong>
                            <span className="rank-value">
                              {metric.format(item.value)}
                              {item.secondary && <small>{item.secondary}</small>}
                            </span>
                          </div>
                          <div className="rank-track" aria-hidden="true">
                            <i style={{ ['--w' as string]: `${width}%` }} />
                          </div>
                        </div>
                      </li>
                    );
                  })}
                </ol>
                <p className="rank-unit-note"><span>单位：{metric.unit}</span><span>柱长按榜首数值等比缩放</span></p>
              </div>
            </div>

            <div className="ranking-stage-foot">
              <div className="story-progress" aria-hidden="true">
                <span style={{ transform: `scaleX(${Math.min(1, Math.max(0, progress))})` }} />
              </div>
              <span className="story-counter">{String(activeIndex + 1).padStart(2, '0')} / {String(n).padStart(2, '0')}</span>
            </div>
            <span className="sr-only" aria-live="polite">
              当前榜单：{metric.title}，第一名 {items[0]?.name}，{items[0] ? metric.format(items[0].value) : ''}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

function ReplyNetwork() {
  const { network, stats } = report;
  const nodes = network.nodes;
  const edges = network.edges;
  const nodeById = useMemo(() => new Map(nodes.map((n) => [n.id, n])), [nodes]);
  const mostConnected = useMemo(() => [...nodes].sort((a, b) => (b.outTotal + b.inTotal) - (a.outTotal + a.inTotal))[0], [nodes]);
  const [selectedId, setSelectedId] = useState(mostConnected.id);
  const selected = nodeById.get(selectedId) || mostConnected;

  const maxCount = Math.max(...nodes.map((n) => n.count), 1);
  const cx = 320, cy = 320, rx = 226, ry = 218;

  // 大节点与小节点交错排布，整张图更均衡；人数不固定，按节点总数的一半交错
  const layout = useMemo(() => {
    const sorted = [...nodes].sort((a, b) => b.count - a.count);
    const half = Math.ceil(sorted.length / 2);
    const ordered: NetworkNode[] = [];
    for (let i = 0; i < half; i++) {
      if (sorted[i]) ordered.push(sorted[i]);
      if (sorted[i + half]) ordered.push(sorted[i + half]);
    }
    const map = new Map<string, { x: number; y: number; cos: number; sin: number; r: number; anchor: 'start' | 'end' | 'middle' }>();
    ordered.forEach((n, i) => {
      const angle = ((-90 + i * (360 / ordered.length)) * Math.PI) / 180;
      const cos = Math.cos(angle), sin = Math.sin(angle);
      const x = cx + cos * rx;
      const y = cy + sin * ry;
      const r = 12 + Math.sqrt(n.count / maxCount) * 15;
      const anchor = cos > 0.3 ? 'start' : cos < -0.3 ? 'end' : 'middle';
      map.set(n.id, { x, y, cos, sin, r, anchor });
    });
    return map;
  }, [nodes, maxCount]);

  const highlightedEdges = useMemo(() => {
    const outgoing = edges.filter((e) => e.source === selectedId);
    const incoming = edges.filter((e) => e.target === selectedId);
    return { outgoing, incoming };
  }, [edges, selectedId]);

  const neighborIds = useMemo(() => {
    const set = new Set<string>();
    for (const e of highlightedEdges.outgoing) set.add(e.target);
    for (const e of highlightedEdges.incoming) set.add(e.source);
    return set;
  }, [highlightedEdges]);

  const topEdge = edges[0];
  const topEdgeLabel = topEdge ? `${nodeById.get(topEdge.source)?.name} → ${nodeById.get(topEdge.target)?.name}，${topEdge.weight} 次` : '';

  const edgePath = (e: NetworkEdge) => {
    const a = layout.get(e.source); const b = layout.get(e.target);
    if (!a || !b) return '';
    const dx = b.x - a.x, dy = b.y - a.y;
    const len = Math.hypot(dx, dy) || 1;
    const bend = Math.min(56, len * 0.16);
    const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
    const px = -dy / len, py = dx / len;
    return `M ${a.x.toFixed(1)} ${a.y.toFixed(1)} Q ${(mx + px * bend).toFixed(1)} ${(my + py * bend).toFixed(1)} ${b.x.toFixed(1)} ${b.y.toFixed(1)}`;
  };

  return (
    <div className="network-layout">
      <div className="network-copy">
        <p className="block-kicker"><span>03.2</span> 回复线路图</p>
        <h3>一句话，<br /><span className="gradient-text">被另一句话接住。</span></h3>
        <p className="section-lead">
          把 {stats.peopleCount} 位群友当作节点，把直接回复当作连线，茶馆就成了一张会发光的电路图。
          线越粗，说明彼此接话越多。
        </p>

        <div className="network-detail" aria-live="polite">
          <div className="network-person">
            <span className="network-person-avatar"><Avatar src={selected.avatar} name={selected.name} /></span>
            <div>
              <strong>{selected.name}</strong>
              <span>发言 {selected.count} 条 · 出勤 {report.people.find((p) => p.id === selected.id)?.activeDays ?? 0} 天</span>
            </div>
          </div>
          <div className="network-stats">
            <div>
              <span><i className="edge-swatch out" aria-hidden="true" />TA 回复别人</span>
              <strong>{selected.outTotal}<small> 次</small></strong>
            </div>
            <div>
              <span><i className="edge-swatch in" aria-hidden="true" />别人回复 TA</span>
              <strong>{selected.inTotal}<small> 次</small></strong>
            </div>
          </div>
          <ul className="network-facts">
            <li><i className="edge-swatch out" aria-hidden="true" /><span>最常回复</span><strong>{selected.topOut ? `${selected.topOut.name} · ${selected.topOut.count} 次` : '还没有回复过别人'}</strong></li>
            <li><i className="edge-swatch in" aria-hidden="true" /><span>最常收到</span><strong>{selected.topIn ? `${selected.topIn.name} 的回复 · ${selected.topIn.count} 次` : '还没有收到回复'}</strong></li>
          </ul>
        </div>

        <p className="network-top-edge">最粗的一条线：<strong>{topEdgeLabel}</strong></p>
        <p className="network-hint">悬停或点击右侧任意头像，查看 TA 的回复线路。</p>
      </div>

      <div className="network-visual">
        <div className="network-halo" aria-hidden="true" />
        <svg className="network-svg" viewBox="0 0 640 640" role="group" aria-label="群友回复关系图，点击或悬停头像查看详情">
          <defs>
            <filter id="nodeGlow" x="-100%" y="-100%" width="300%" height="300%">
              <feGaussianBlur stdDeviation="6" result="blur" />
              <feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge>
            </filter>
            <radialGradient id="networkCore" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#4ee8ff" stopOpacity="0.16" />
              <stop offset="50%" stopColor="#786dff" stopOpacity="0.07" />
              <stop offset="100%" stopColor="#050b1c" stopOpacity="0" />
            </radialGradient>
            <linearGradient id="edgeOut" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="640" y2="640">
              <stop offset="0%" stopColor="#4ef3e9" />
              <stop offset="55%" stopColor="#54c5ff" />
              <stop offset="100%" stopColor="#6f90ff" />
            </linearGradient>
            <linearGradient id="edgeIn" gradientUnits="userSpaceOnUse" x1="640" y1="0" x2="0" y2="640">
              <stop offset="0%" stopColor="#ff86df" />
              <stop offset="55%" stopColor="#c97cff" />
              <stop offset="100%" stopColor="#8b7dff" />
            </linearGradient>
            {nodes.map((n) => {
              const pos = layout.get(n.id);
              if (!pos) return null;
              return <clipPath key={n.id} id={`clip-${n.id}`}><circle cx={pos.x} cy={pos.y} r={pos.r - 2} /></clipPath>;
            })}
          </defs>

          <circle cx={cx} cy={cy} r="210" fill="url(#networkCore)" />
          <circle cx={cx} cy={cy} r={rx} fill="none" stroke="rgba(130,177,255,.10)" strokeWidth="1" strokeDasharray="2 8" />
          <circle cx={cx} cy={cy} r={rx * 0.56} fill="none" stroke="rgba(130,177,255,.07)" strokeWidth="1" />

          <g className="network-edges">
            {edges.map((e) => {
              const isOut = e.source === selectedId;
              const isIn = e.target === selectedId;
              const active = isOut || isIn;
              const dim = !active;
              return (
                <path
                  key={`${e.source}-${e.target}`}
                  d={edgePath(e)}
                  className={`network-edge ${isOut ? 'is-out' : ''} ${isIn ? 'is-in' : ''} ${dim ? 'is-dim' : ''}`}
                  strokeWidth={active ? Math.max(1.4, Math.min(5, e.weight * 0.4 + 0.8)) : Math.max(0.6, Math.min(2.2, e.weight * 0.16))}
                />
              );
            })}
          </g>

          <g className="network-nodes">
            {nodes.map((n) => {
              const pos = layout.get(n.id);
              if (!pos) return null;
              const isSelected = n.id === selectedId;
              const isNeighbor = neighborIds.has(n.id);
              const dim = !isSelected && !isNeighbor;
              const labelX = cx + pos.cos * (rx + pos.r + 12);
              const labelY = cy + pos.sin * (ry + pos.r + 9);
              return (
                <g
                  key={n.id}
                  className={`node-group ${isSelected ? 'is-selected' : ''} ${isNeighbor ? 'is-neighbor' : ''} ${dim ? 'is-dim' : ''}`}
                  role="button"
                  tabIndex={0}
                  aria-label={`${n.name}，发言 ${n.count} 条，发出 ${n.outTotal} 次回复，收到 ${n.inTotal} 次回复`}
                  aria-pressed={isSelected}
                  onMouseEnter={() => setSelectedId(n.id)}
                  onFocus={() => setSelectedId(n.id)}
                  onClick={() => setSelectedId(n.id)}
                  onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setSelectedId(n.id); } }}
                >
                  <circle cx={pos.x} cy={pos.y} r={pos.r + 7} className="node-halo" />
                  <circle cx={pos.x} cy={pos.y} r={pos.r + 1.5} className="node-ring" filter={isSelected ? 'url(#nodeGlow)' : undefined} />
                  {n.avatar ? (
                    <image
                      href={asset(n.avatar)}
                      x={pos.x - pos.r + 2} y={pos.y - pos.r + 2}
                      width={(pos.r - 2) * 2} height={(pos.r - 2) * 2}
                      clipPath={`url(#clip-${n.id})`}
                      preserveAspectRatio="xMidYMid slice"
                    />
                  ) : (
                    <>
                      <circle cx={pos.x} cy={pos.y} r={pos.r - 2} fill="#0d2346" />
                      <text x={pos.x} y={pos.y + 1} textAnchor="middle" dominantBaseline="central" className="node-fallback">{n.name.slice(0, 1)}</text>
                    </>
                  )}
                  <circle cx={pos.x} cy={pos.y} r={Math.max(5, pos.r * 0.56)} className="node-hit" />
                  <text x={labelX} y={labelY} textAnchor={pos.anchor} dominantBaseline="central" className="node-label">{n.name}</text>
                </g>
              );
            })}
          </g>
        </svg>
        <div className="network-badge badge-out"><i /> 发出</div>
        <div className="network-badge badge-in"><i /> 收到</div>
      </div>
    </div>
  );
}

function Honors() {
  const { honors } = report;
  return (
    <div className="honors">
      <div className="honors-head">
        <p className="block-kicker"><span>03.3</span> 年度头衔</p>
        <h3>还有一些称号，<br /><span className="soft-text">数据说了算。</span></h3>
      </div>
      <div className="honor-grid">
        {honors.map((h, i) => (
          <article key={h.key} className="honor-item" style={{ ['--i' as string]: i }}>
            <div className="honor-label"><span>{h.label}</span><span className="honor-value">{h.value}<small>{h.unit}</small></span></div>
            <div className="honor-person">
              <span className="honor-avatar"><Avatar src={h.avatar} name={h.name} /></span>
              <strong>{h.name}</strong>
            </div>
            <p>{h.detail}</p>
          </article>
        ))}
      </div>
    </div>
  );
}

export default function People() {
  const { ref, inView } = useInView<HTMLElement>({ threshold: 0.06 });
  return (
    <section id="people" ref={ref} className={`people section ${inView ? 'is-inview' : ''}`}>
      <div className="people-glow" aria-hidden="true" />
      <div className="container">
        <div className="people-head">
          <ChapterMark index="03" label="群友" tone="violet" />
          <h2>{report.stats.peopleCount} 位群友，<br /><span className="soft-text">各有各的营业方式。</span></h2>
          <p className="section-lead">
            有人靠话多，有人靠表情包，有人一到深夜就上线。
            换一个维度，榜单就会换一批名字。
          </p>
        </div>

        <Rankings />
        <div className="section-divider" aria-hidden="true"><span /></div>
        <ReplyNetwork />
        <div className="section-divider" aria-hidden="true"><span /></div>
        <Honors />
      </div>
    </section>
  );
}
