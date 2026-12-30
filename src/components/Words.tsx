import { memo, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { KeyboardEvent } from 'react';
import CloudLayout from 'd3-cloud';
import { useInView, usePinnedProgress, usePrefersReducedMotion } from '../hooks';
import { report } from '../lib/report';
import type { CloudWord } from '../lib/types';
import { ChapterMark } from './ChapterMark';

interface CloudDatum {
  text: string;
  size: number;
  count: number;
  theme: string;
  font?: string;
  style?: string;
  weight?: string | number;
  rotate?: number;
  padding?: number;
  x?: number;
  y?: number;
}

interface PlacedDatum extends CloudDatum {
  x: number;
  y: number;
  size: number;
  rotate: number;
}

const FONT_STACK = '"Noto Sans SC Variable", "Noto Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';

/** 固定种子的伪随机数，保证每次排版一致 */
function seededRandom(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/** 根据词云画布的实际宽高决定字号范围与安全留白，适配不同视口高度 */
function makeSizer(width: number, height: number) {
  const narrow = width < 520;
  const mid = width < 740;
  // insetX / insetTop / insetBottom 预留出边距与“N 个词在场”角标的位置
  const insetX = narrow ? 12 : mid ? 20 : 28;
  const insetTop = narrow ? 30 : mid ? 36 : 42;
  const insetBottom = narrow ? 12 : 14;
  const usableH = Math.max(80, height - insetTop - insetBottom);
  const cap = narrow ? 40 : mid ? 58 : 86;
  const max = Math.max(22, Math.min(cap, width * (narrow ? 0.115 : 0.125), usableH * (narrow ? 0.18 : 0.16)));
  const min = narrow ? 9.6 : mid ? 12 : 13.5;
  const pad = narrow ? 0.8 : mid ? 1.4 : 1.8;
  return { min, max, pad, insetX, insetTop, insetBottom };
}

const WordCloud = memo(function WordCloud({
  words,
  activeTheme,
  selectedText,
  onSelect,
  onHiddenCount,
}: {
  words: CloudWord[];
  activeTheme: string;
  selectedText: string;
  onSelect: (text: string) => void;
  onHiddenCount: (count: number) => void;
}) {
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const [size, setSize] = useState({ width: 0, height: 0 });
  const [placed, setPlaced] = useState<PlacedDatum[]>([]);
  const [fontsReady, setFontsReady] = useState(false);
  const [layoutDone, setLayoutDone] = useState(false);

  // 词云在 Canvas 里量字宽，必须先把词里用到的中文字形分片加载完
  useEffect(() => {
    let alive = true;
    const fonts = (document as Document & { fonts?: FontFaceSet }).fonts;
    if (!fonts) {
      setFontsReady(true);
      return;
    }
    const sample = words.map((w) => w.text).join('') + '0123456789';
    Promise.all([
      fonts.load(`700 36px ${FONT_STACK}`, sample),
      fonts.ready,
    ])
      .catch(() => undefined)
      .then(() => { if (alive) setFontsReady(true); });
    return () => { alive = false; };
  }, [words]);

  useLayoutEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    let raf = 0;
    const measure = () => {
      raf = 0;
      const w = Math.round(el.clientWidth);
      const h = Math.round(el.clientHeight);
      if (w > 0 && h > 0) {
        setSize((prev) => (prev.width === w && prev.height === h ? prev : { width: w, height: h }));
      }
    };
    measure();
    const ro = new ResizeObserver(() => {
      if (!raf) raf = requestAnimationFrame(measure);
    });
    ro.observe(el);
    return () => {
      ro.disconnect();
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  // 用 layout effect 同步重排，切换主题时不会先闪出上一版的词
  useLayoutEffect(() => {
    if (!fontsReady || !size.width || !size.height) return;
    setLayoutDone(false);
    const sizer = makeSizer(size.width, size.height);
    const layoutWidth = Math.max(80, size.width - sizer.insetX * 2);
    const layoutHeight = Math.max(80, size.height - sizer.insetTop - sizer.insetBottom);
    const maxCount = Math.max(...words.map((w) => w.count), 1);
    const minCount = Math.min(...words.map((w) => w.count), 0);
    const span = Math.max(1, maxCount - minCount);
    const rand = seededRandom(20261231);

    // d3-cloud 2.x：先按词频从大到小准备字形，再逐个尝试放入居中的内框
    const layout = new CloudLayout()
      .canvas(() => document.createElement('canvas'))
      .size([layoutWidth, layoutHeight])
      .overflow(false)
      .strategy('archimedean')
      .random(rand);

    const ordered = [...words].sort((a, b) => b.count - a.count || a.text.localeCompare(b.text, 'zh-Hans-CN'));
    const next: PlacedDatum[] = [];
    for (const w of ordered) {
      const t = (w.count - minCount) / span;
      const fontSize = Math.max(1, Math.round(sizer.min + Math.pow(t, 0.68) * (sizer.max - sizer.min)));
      const datum: CloudDatum = {
        text: w.text,
        count: w.count,
        theme: w.theme,
        size: fontSize,
        font: FONT_STACK,
        weight: 700,
        padding: sizer.pad,
      };
      const sprite = layout.getSprite(w.text, {
        font: FONT_STACK,
        weight: 700,
        size: fontSize,
        padding: sizer.pad,
        rotate: 0,
        datum,
      });
      if (!sprite) continue;
      const spot = layout.place(sprite);
      if (!spot) continue;
      next.push({
        ...datum,
        x: spot.x,
        y: spot.y,
        size: fontSize,
        rotate: 0,
      });
    }

    setPlaced(next);
    setLayoutDone(true);
  }, [fontsReady, size.width, size.height, words]);

  const placedByText = useMemo(() => new Map(placed.map((p) => [p.text, p])), [placed]);
  // 没能挤进画面的词数交给父级，显示在词云下方的提示行里，避免盖住画面
  useEffect(() => {
    if (layoutDone) onHiddenCount(Math.max(0, words.length - placed.length));
  }, [layoutDone, onHiddenCount, placed.length, words.length]);
  const frame = makeSizer(size.width, size.height);
  const layoutWidth = Math.max(80, size.width - frame.insetX * 2);
  const layoutHeight = Math.max(80, size.height - frame.insetTop - frame.insetBottom);
  const originX = frame.insetX + layoutWidth / 2;
  const originY = frame.insetTop + layoutHeight / 2;

  return (
    <div className="cloud-canvas" ref={wrapRef}>
      <div className={`cloud-loading ${layoutDone && placed.length ? 'is-hidden' : ''}`} aria-hidden={layoutDone}>
        <span className="cloud-loader-ring" />
        <span>正在排布 {words.length} 个词…</span>
      </div>
      {size.width > 0 && placed.length > 0 && (
        <svg
          className={`cloud-svg ${layoutDone ? 'is-ready' : ''}`}
          viewBox={`0 0 ${size.width} ${size.height}`}
          role="group"
          aria-label={`年度词云，共 ${words.length} 个词。使用 Tab 键或方向键可逐个查看。`}
        >
          <defs>
            <filter id="cloudWordGlow" x="-40%" y="-80%" width="180%" height="260%">
              <feGaussianBlur stdDeviation="5" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>
          <g transform={`translate(${originX} ${originY})`}>
            {placed.map((p, i) => {
              const meta = words.find((w) => w.text === p.text);
              if (!meta) return null;
              const color = report.cloud.themes[p.theme]?.color || '#8ea8ce';
              const isSelected = selectedText === p.text;
              const isDim = activeTheme !== 'all' && p.theme !== activeTheme;
              return (
                <g
                  key={p.text}
                  className={`cloud-word theme-${p.theme} ${isSelected ? 'is-selected' : ''} ${isDim ? 'is-dim' : ''}`}
                  transform={`translate(${p.x.toFixed(1)} ${p.y.toFixed(1)})`}
                  role="button"
                  tabIndex={isDim ? -1 : 0}
                  aria-label={`${p.text}，出现 ${p.count} 次，属于${report.cloud.themes[p.theme]?.name || '其他'}主题`}
                  aria-pressed={isSelected}
                  style={{
                    ['--word-color' as string]: color,
                    ['--word-size' as string]: `${p.size}px`,
                    ['--i' as string]: i,
                    transitionDelay: layoutDone ? '0ms' : `${Math.min(400, i * 9)}ms`,
                  }}
                  onMouseEnter={() => { if (!isDim) onSelect(p.text); }}
                  onFocus={() => onSelect(p.text)}
                  onClick={() => { if (!isDim) onSelect(p.text); }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      if (!isDim) onSelect(p.text);
                      return;
                    }
                    // 方向键在当前高亮的词之间前后移动（聚焦即选中）
                    const step = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0;
                    if (!step) return;
                    e.preventDefault();
                    const list = Array.from(
                      e.currentTarget.parentElement?.querySelectorAll<SVGGElement>('.cloud-word:not(.is-dim)') || [],
                    );
                    const at = list.indexOf(e.currentTarget);
                    if (at < 0 || list.length === 0) return;
                    list[(at + step + list.length) % list.length]?.focus();
                  }}
                >
                  <text
                    textAnchor="middle"
                    fontSize={p.size}
                    fontWeight={isSelected ? 800 : 700}
                    fill={isSelected ? '#ffffff' : color}
                    filter={isSelected ? 'url(#cloudWordGlow)' : undefined}
                    style={{ fontSize: `${p.size}px` }}
                  >
                    {meta.text}
                  </text>
                </g>
              );
            })}
          </g>
        </svg>
      )}
      <span className="cloud-corner corner-tl" aria-hidden="true" />
      <span className="cloud-corner corner-br" aria-hidden="true" />
      {placedByText.size > 0 && (
        <span className="cloud-count-label" aria-hidden="true">{placedByText.size} 个词在场</span>
      )}
    </div>
  );
});

const PHRASE_TONES = ['cyan', 'glass', 'pink', 'violet', 'blue', 'glass', 'pink'];

const THEME_TONE_B = ['#8b5cff', '#2b8cff', '#8b5cff', '#a06bff'];

export default function Words() {
  const { cloud: cloudData, catchphrases } = report;
  const { ref, inView } = useInView<HTMLElement>({ threshold: 0.08 });
  const words = cloudData.words;
  const [selectedText, setSelectedText] = useState<string>(words[0]?.text || '');
  const [hiddenWords, setHiddenWords] = useState(0);

  const themeKeys = useMemo(() => Object.keys(cloudData.themes), [cloudData.themes]);
  const themes = useMemo(() => ['all', ...themeKeys], [themeKeys]);
  const n = themes.length;
  const themeCounts = useMemo(() => {
    const counts: Record<string, number> = { all: words.length };
    for (const key of themeKeys) counts[key] = words.filter((w) => w.theme === key).length;
    return counts;
  }, [themeKeys, words]);

  const themeName = (key: string) => (key === 'all' ? '全部' : cloudData.themes[key]?.name || key);
  const themeColor = (key: string) => (key === 'all' ? '#4ef3e9' : cloudData.themes[key]?.color || '#4ef3e9');

  // 钉住舞台：滚到哪一段，词云就聚到哪个主题
  const { ref: storyRef, progress } = usePinnedProgress<HTMLDivElement>();
  const reduced = usePrefersReducedMotion();
  const tabsRef = useRef<Array<HTMLButtonElement | null>>([]);
  const activeIndex = Math.min(n - 1, Math.max(0, Math.floor(progress * n)));
  const activeTheme = themes[activeIndex];
  const tone = { a: themeColor(activeTheme), b: THEME_TONE_B[activeIndex % THEME_TONE_B.length] };
  const totalHeight = 100 + (n - 1) * 72;

  const filteredWords = useMemo(
    () => (activeTheme === 'all' ? words : words.filter((w) => w.theme === activeTheme)),
    [activeTheme, words],
  );

  // 切换主题时，如果当前选中的词不在新主题里，就落到新主题的第一个词
  useEffect(() => {
    const pool = activeTheme === 'all' ? words : words.filter((w) => w.theme === activeTheme);
    setSelectedText((current) => (pool.some((w) => w.text === current) ? current : pool[0]?.text || words[0]?.text || ''));
  }, [activeTheme, words]);

  const selected = useMemo(
    () => words.find((w) => w.text === selectedText && (activeTheme === 'all' || w.theme === activeTheme)) || filteredWords[0] || words[0],
    [activeTheme, filteredWords, selectedText, words],
  );
  const selectedRank = selected ? words.findIndex((w) => w.text === selected.text) + 1 : 0;
  const selectedTheme = selected ? cloudData.themes[selected.theme] : undefined;
  const topCount = words[0]?.count || 1;

  const themeTopWords = useMemo(() => filteredWords.slice(0, 5), [filteredWords]);

  // 点击 / 键盘切换：直接滚到对应主题的区间中部，让滚动进度与选中标签同步
  const jumpTo = (index: number) => {
    const el = storyRef.current;
    if (!el) return;
    const total = el.offsetHeight - window.innerHeight;
    if (total <= 0) return;
    const top = window.scrollY + el.getBoundingClientRect().top + total * ((index + 0.5) / n);
    window.scrollTo({ top: Math.max(0, top), behavior: reduced ? 'auto' : 'smooth' });
  };

  // 窄屏下标签横向滚动，保证当前主题始终露在可视区域内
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
    <section id="words" ref={ref} className={`words section ${inView ? 'is-inview' : ''}`}>
      <div className="words-bg" aria-hidden="true">
        <span className="words-orb orb-a" />
        <span className="words-orb orb-b" />
      </div>
      <div className="container">
        <div className="words-head">
          <div className="words-head-title">
            <ChapterMark index="04" label="茶馆词典" />
            <h2>这一年，<br /><span className="soft-text">我们反复提起的词。</span></h2>
          </div>
          <div className="words-head-side">
            <p className="section-lead">
              从 {words.length} 个候选词里，按出现次数排出茶馆的年度词典。
              颜色代表话题：工具、学业，还有群友之间的日常玩笑。
              点击主题标签，词云会随话题重新聚拢。
            </p>
          </div>
        </div>

        <div
          ref={storyRef}
          className="words-story"
          style={{
            height: `${totalHeight}vh`,
            ['--accent' as string]: tone.a,
            ['--accent-b' as string]: tone.b,
          }}
          aria-label="主题词云滚动切换"
        >
          <div className="words-stage">
            <div className="words-stage-bg" aria-hidden="true">
              <span className="words-stage-glow" />
            </div>

            <div className="words-stage-inner">
              <div className="words-stage-top">
                <span className="story-kicker"><i aria-hidden="true" /> 主题词云</span>
                <div className="cloud-legend" role="tablist" aria-label="茶馆词典主题">
                  {themes.map((key, i) => (
                    <button
                      key={key}
                      ref={(el) => { tabsRef.current[i] = el; }}
                      type="button"
                      role="tab"
                      id={`word-theme-tab-${key}`}
                      aria-selected={activeIndex === i}
                      aria-controls="words-panel"
                      tabIndex={activeIndex === i ? 0 : -1}
                      className={`legend-chip theme-${key} ${activeIndex === i ? 'is-active' : ''}`}
                      onClick={() => jumpTo(i)}
                      onKeyDown={(e) => onTabKeyDown(e, i)}
                    >
                      <i aria-hidden="true" style={key === 'all' ? undefined : { background: themeColor(key) }} />
                      {themeName(key)}
                      <span>{themeCounts[key]}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div
                className="cloud-console"
                role="tabpanel"
                id="words-panel"
                aria-labelledby={`word-theme-tab-${activeTheme}`}
              >
                <div className="cloud-stage">
                  <div className="cloud-stage-bar">
                    <span className="cloud-stage-title">年度词云</span>
                    <span className="cloud-stage-meta">
                      {activeTheme === 'all' ? `全部 ${words.length} 词` : `${themeName(activeTheme)} · ${filteredWords.length} 词`}
                      <i aria-hidden="true" />
                      字号按出现次数缩放
                    </span>
                  </div>
                  <WordCloud
                    words={filteredWords}
                    activeTheme={activeTheme}
                    selectedText={selected?.text || ''}
                    onSelect={setSelectedText}
                    onHiddenCount={setHiddenWords}
                  />
                  <p className="cloud-stage-hint">
                    <span className="desktop-only">把鼠标停在词上，或在键盘上按 Tab，右侧会讲出它的故事。</span>
                    <span className="mobile-only">点一下任意一个词，看看它在茶馆里出现了多少次。</span>
                    {hiddenWords > 0 && (
                      <span className="cloud-overflow-note">画面有限，还有 {hiddenWords} 个词没挤进词云</span>
                    )}
                  </p>
                </div>

                <aside className="word-detail" aria-live="polite" style={{ ['--theme-color' as string]: selectedTheme?.color || '#4ef3e9' }}>
                  <div className="word-detail-top">
                    <span className="word-detail-tag">
                      <i aria-hidden="true" />
                      {selectedTheme?.name || '年度词'}
                    </span>
                    <span className="word-detail-rank">热度第 {selectedRank} 位</span>
                  </div>

                  <div className="word-detail-hero" key={selected?.text}>
                    <h3>{selected?.text}</h3>
                    <div className="word-detail-count">
                      <strong>{selected?.count ?? 0}</strong>
                      <span>次提及</span>
                    </div>
                  </div>

                  <div className="word-detail-bar" aria-hidden="true">
                    <i style={{ width: `${Math.max(3, ((selected?.count || 0) / topCount) * 100)}%` }} />
                  </div>

                  <dl className="word-detail-facts">
                    <div>
                      <dt>最常说的人</dt>
                      <dd>{selected?.topSpeaker || '茶馆众人'}<small>{selected ? ` · ${selected.topSpeakerCount} 次` : ''}</small></dd>
                    </div>
                    <div>
                      <dt>在这一年里</dt>
                      <dd>平均每千条消息出现 {selected?.weight ?? 0} 次</dd>
                    </div>
                  </dl>

                  <div className="word-detail-quote" key={`q-${selected?.text}`}>
                    <span className="quote-eyebrow">群聊原声</span>
                    <p>{selected?.example ? `“${selected.example}”` : '“这句话常出现在很长的消息里，一时找不到合适的短句。”'}</p>
                  </div>

                  {themeTopWords.length > 0 && (
                    <div className="word-theme-top">
                      <span>{activeTheme === 'all' ? '全站前五' : `${themeName(activeTheme)} · 前五`}</span>
                      <div className="word-theme-chips">
                        {themeTopWords.map((w) => (
                          <button
                            key={w.text}
                            type="button"
                            className={w.text === selected?.text ? 'is-active' : ''}
                            onClick={() => setSelectedText(w.text)}
                          >
                            {w.text}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </aside>
              </div>

              <div className="words-stage-foot">
                <div className="story-progress" aria-hidden="true">
                  <span style={{ transform: `scaleX(${Math.min(1, Math.max(0, progress))})` }} />
                </div>
                <span className="story-counter">{String(activeIndex + 1).padStart(2, '0')} / {String(n).padStart(2, '0')}</span>
              </div>
              <span className="sr-only" aria-live="polite">
                当前主题：{themeName(activeTheme)}，共 {filteredWords.length} 个词{selected ? `，正在查看「${selected.text}」` : ''}
              </span>
            </div>
          </div>
        </div>

        <div className="section-divider" aria-hidden="true"><span /></div>

        <div className="phrases-layout">
          <div className="phrases-copy">
            <p className="block-kicker"><span>04.2</span> 茶馆口头禅</p>
            <h3>有些话，<br /><span className="gradient-text">不用打完。</span></h3>
            <p className="section-lead">
              只统计整条消息都是同一句的纯文字发言。一个问号、一个表情，或者两个字母，就足够接上话。
            </p>
            <p className="phrases-footnote">
              共统计到 {catchphrases.length} 句出现 5 次以上的短口头禅。没有把长句里的片段算进来，也没有替谁改写语气。
            </p>
          </div>

          <div className="phrases-stage">
            <div className="phrases-grid">
              {catchphrases.map((item, i) => {
                const max = catchphrases[0]?.count || 1;
                const size = 0.84 + (item.count / max) * 0.52;
                return (
                  <div
                    key={item.text}
                    className={`phrase-bubble tone-${PHRASE_TONES[i % PHRASE_TONES.length]}`}
                    style={{ ['--s' as string]: size, ['--i' as string]: i }}
                  >
                    <span className="phrase-rank">{String(i + 1).padStart(2, '0')}</span>
                    <strong>{item.text}</strong>
                    <span className="phrase-count">{item.count}<small> 次</small></span>
                  </div>
                );
              })}
            </div>
            <div className="phrases-rail" aria-hidden="true">
              {catchphrases.slice(0, 6).map((item, i) => (
                <span key={item.text} style={{ display: 'contents' }}>
                  {i > 0 && <i />}
                  <span>{item.text}</span>
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
