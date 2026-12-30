import { useEffect, useState } from 'react';
import { asset, report, sections } from '../lib/report';
import { useEscape, useScrollLock, useSectionSpy } from '../hooks';

const spyIds = sections.map((s) => s.id);

export default function Header() {
  const [scrolled, setScrolled] = useState(false);
  const [progress, setProgress] = useState(0);
  const [open, setOpen] = useState(false);
  const active = useSectionSpy(spyIds);
  useScrollLock(open);
  useEscape(open, () => setOpen(false));

  useEffect(() => {
    let raf = 0;
    const update = () => {
      raf = 0;
      const y = window.scrollY;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      setScrolled(y > 24);
      setProgress(max > 0 ? Math.min(1, y / max) : 0);
    };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(update); };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  const go = (id: string) => {
    setOpen(false);
    const el = document.getElementById(id);
    if (!el) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    el.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
  };

  return (
    <>
      <a className="skip-link" href="#overview">跳到正文</a>
      <header className={`site-header ${scrolled ? 'is-scrolled' : ''}`}>
        <div className="header-inner">
          <a className="brand" href="#top" onClick={(e) => { e.preventDefault(); go('top'); }} aria-label="DoublEE 茶馆 2026 年度报告，回到顶部">
            <span className="brand-chip"><img src={asset('media/avatar-group.webp')} alt="" /></span>
            <span className="brand-text">
              <strong>DoublEE 茶馆</strong>
              <span>2026 年度报告</span>
            </span>
          </a>

          <div className="header-right">
            <button
              className="menu-button"
              type="button"
              aria-label={open ? '关闭目录' : '打开目录'}
              aria-expanded={open}
              aria-controls="mobile-menu"
              onClick={() => setOpen((v) => !v)}
            >
              <span /><span />
            </button>
          </div>
        </div>
        <div className="header-progress" aria-hidden="true">
          <span style={{ transform: `scaleX(${progress})` }} />
        </div>
      </header>

      <div id="mobile-menu" className={`mobile-menu ${open ? 'is-open' : ''}`} aria-hidden={!open}>
        <div className="mobile-menu-inner">
          <p className="mobile-menu-kicker">DoublEE 茶馆 · {report.meta.year} 年度报告</p>
          <nav aria-label="移动端章节导航">
            {sections.map((item) => (
              <a
                key={item.id}
                href={`#${item.id}`}
                className={active === item.id ? 'is-active' : ''}
                onClick={(e) => { e.preventDefault(); go(item.id); }}
              >
                <span>{item.index}</span>
                <strong>{item.label}</strong>
              </a>
            ))}
          </nav>
          <p className="mobile-menu-note">统计区间 {report.meta.periodLabel}<br />北京时间（UTC+8）</p>
        </div>
      </div>
    </>
  );
}
