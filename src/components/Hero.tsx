import { asset, fmt, report } from '../lib/report';

function CircuitField() {
  const traces = [
    { d: 'M1148 385 H1206 L1244 347 H1346 L1378 315 H1424', tone: 'pink', delay: 0.9, dot: [1424, 315] },
    { d: 'M1168 438 H1244 L1280 474 H1362 L1392 504 H1436', tone: 'violet', delay: 1.05, dot: [1436, 504] },
    { d: 'M1120 256 V192 L1086 158 V86', tone: 'cyan', delay: 0.75, dot: [1086, 86] },
    { d: 'M1172 570 H1224 L1264 610 H1316 L1350 644 H1408', tone: 'pink', delay: 1.2, dot: [1408, 644] },
    { d: 'M1044 642 V706 L1076 738 V812', tone: 'violet', delay: 0.85, dot: [1076, 812] },
    { d: 'M984 644 V680 L948 716 V774', tone: 'blue', delay: 1, dot: [948, 774] },
    { d: 'M1096 216 H1180 L1212 184 H1304 L1330 158 H1368', tone: 'violet', delay: 1.15, dot: [1368, 158] },
    { d: 'M902 468 H834 L794 508 H742', tone: 'cyan', delay: 0.65, dot: [742, 508], fade: true },
    { d: 'M894 654 V722 L858 758 V794', tone: 'cyan', delay: 1.1, dot: [858, 794], fade: true },
  ];
  return (
    <svg className="circuit-field" viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <linearGradient id="traceCyan" x1="0" x2="1">
          <stop offset="0" stopColor="#4df5e9" stopOpacity="0.15" />
          <stop offset="0.55" stopColor="#4df5e9" stopOpacity="0.85" />
          <stop offset="1" stopColor="#71b6ff" stopOpacity="0.95" />
        </linearGradient>
        <linearGradient id="traceViolet" x1="0" x2="1">
          <stop offset="0" stopColor="#6a8dff" stopOpacity="0.15" />
          <stop offset="0.45" stopColor="#a573ff" stopOpacity="0.85" />
          <stop offset="1" stopColor="#ff6ed8" stopOpacity="0.95" />
        </linearGradient>
        <linearGradient id="tracePink" x1="0" x2="1">
          <stop offset="0" stopColor="#9d72ff" stopOpacity="0.15" />
          <stop offset="0.5" stopColor="#ff6ed8" stopOpacity="0.8" />
          <stop offset="1" stopColor="#ff8ddf" stopOpacity="0.98" />
        </linearGradient>
        <linearGradient id="traceBlue" x1="0" x2="1">
          <stop offset="0" stopColor="#4df5e9" stopOpacity="0.15" />
          <stop offset="1" stopColor="#5791ff" stopOpacity="0.9" />
        </linearGradient>
        <radialGradient id="nodeGlow">
          <stop offset="0" stopColor="#b9fffb" stopOpacity="0.9" />
          <stop offset="1" stopColor="#63eaff" stopOpacity="0" />
        </radialGradient>
      </defs>
      {traces.map((t, i) => (
        <g key={i} className={`trace-group ${t.fade ? 'trace-fade' : ''}`} style={{ ['--delay' as string]: `${t.delay}s` }}>
          <path d={t.d} className={`trace trace-${t.tone}`} pathLength={1} />
          <circle cx={t.dot[0]} cy={t.dot[1]} r="10" fill="url(#nodeGlow)" className="trace-glow" />
          <circle cx={t.dot[0]} cy={t.dot[1]} r="3.4" className={`trace-dot dot-${t.tone}`} />
        </g>
      ))}
    </svg>
  );
}

export default function Hero() {
  const { stats, meta } = report;
  return (
    <section id="top" className="hero">
      <div className="hero-backdrop" aria-hidden="true">
        <div className="hero-aurora aurora-a" />
        <div className="hero-aurora aurora-b" />
        <div className="hero-grid" />
        <span className="hero-year">{meta.year}</span>
      </div>
      <CircuitField />

      <div className="container hero-inner">
        <div className="hero-copy">
          <p className="hero-edition hero-anim" style={{ ['--d' as string]: '0.05s' }}>
            <span className="live-dot" aria-hidden="true" />
            {meta.groupName} · {meta.year}
            <span className="edition-sep">/</span>
            {meta.periodShort}
          </p>

          <h1 className="hero-title">
            <span className="hero-line"><span>信号满格，</span></span>
            <span className="hero-line"><span className="gradient-text">茶还热着。</span></span>
          </h1>

          <p className="hero-lead hero-anim" style={{ ['--d' as string]: '0.5s' }}>
            从 {meta.startDate.replaceAll('-', '.')} 到 {meta.endDate.replaceAll('-', '.')}，{stats.calendarDays} 个自然日里的茶馆日常都在这里。
          </p>

          <div className="hero-actions hero-anim" style={{ ['--d' as string]: '0.62s' }}>
            <a className="btn btn-primary" href="#overview">
              开始阅读
              <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 10h11m-4.5-4.5L15 10l-4.5 4.5" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" /></svg>
            </a>
            <a className="text-link" href="#words">先看看年度词云</a>
          </div>

          <dl className="hero-stats hero-anim" style={{ ['--d' as string]: '0.74s' }}>
            <div><dt>真人发言</dt><dd>{fmt.format(stats.humanMessages)}<small>条</small></dd></div>
            <div><dt>有消息的日子</dt><dd>{stats.activeDays}<small>天</small></dd></div>
            <div><dt>茶馆群友</dt><dd>{stats.peopleCount}<small>位</small></dd></div>
          </dl>
        </div>

        <div className="hero-visual hero-anim" style={{ ['--d' as string]: '0.22s' }} aria-label="群头像：一块发光的芯片">
          <div className="chip-halo" aria-hidden="true" />
          <div className="chip-ring ring-a" aria-hidden="true" />
          <div className="chip-ring ring-b" aria-hidden="true" />
          <div className="chip-frame">
            <img src={asset('media/avatar-group.webp')} alt="DoublEE 茶馆群头像：深蓝背景上的青紫发光芯片" fetchPriority="high" />
            <span className="chip-scan" aria-hidden="true" />
          </div>
          <span className="chip-tag tag-a">{fmt.format(stats.humanMessages)} 条发言</span>
          <span className="chip-tag tag-b">{stats.activeDays} 天有茶</span>
          <span className="chip-tag tag-c">{stats.peopleCount} 位群友</span>
        </div>
      </div>

      <div className="container hero-foot">
        <a className="scroll-cue" href="#overview" aria-label="向下滚动到年度总量">
          <span className="scroll-rail"><i /></span>
          <span>向下滚动</span>
        </a>
      </div>
    </section>
  );
}
