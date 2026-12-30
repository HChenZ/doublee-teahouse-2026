import { sections } from '../lib/report';
import { useSectionSpy } from '../hooks';

const railIds = sections.map((s) => s.id);

/** 左侧章节目录：桌面端唯一的章节导航（窄屏收进顶部抽屉），滚动时自动高亮当前章节。 */
export default function ChapterRail() {
  const active = useSectionSpy(railIds);

  const go = (id: string) => {
    const el = document.getElementById(id);
    if (!el) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    el.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
  };

  return (
    <nav className="chapter-rail" aria-label="章节信号轨">
      {sections.map((item) => (
        <a
          key={item.id}
          href={`#${item.id}`}
          className={active === item.id ? 'is-active' : ''}
          aria-label={`${item.index} ${item.label}`}
          aria-current={active === item.id ? 'location' : undefined}
          title={`${item.index} ${item.label}`}
          onClick={(e) => { e.preventDefault(); go(item.id); }}
        >
          <span>{item.index}</span>
          <strong>{item.label}</strong>
        </a>
      ))}
    </nav>
  );
}
