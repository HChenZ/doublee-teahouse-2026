import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useEscape, useInView, useScrollLock } from '../hooks';
import { asset, cnDate, report } from '../lib/report';
import type { GalleryItem } from '../lib/types';
import Avatar from './Avatar';
import { ChapterMark } from './ChapterMark';

const STICKER_TONES = ['cyan', 'violet', 'pink', 'blue', 'amber', 'mint'];

function Lightbox({
  items,
  index,
  onClose,
  onNavigate,
}: {
  items: GalleryItem[];
  index: number;
  onClose: () => void;
  onNavigate: (next: number) => void;
}) {
  const item = items[index];
  // 记住当前图片的原始尺寸：小尺寸表情包限制放大倍数，避免在灯箱里糊成马赛克
  const [natural, setNatural] = useState<{ id: string; w: number; h: number } | null>(null);
  useScrollLock(true);
  useEscape(true, onClose);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') { e.preventDefault(); onNavigate((index + 1) % items.length); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); onNavigate((index - 1 + items.length) % items.length); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [index, items.length, onNavigate]);

  if (!item) return null;
  const known = natural && natural.id === item.id ? natural : null;
  const longest = known ? Math.max(known.w, known.h) : 0;
  const scale = known ? Math.min(2, Math.max(1, 280 / Math.max(1, longest))) : 0;
  const longSide = known ? Math.min(360, Math.round(longest * scale)) : undefined;
  const boxStyle = known
    ? {
        width: Math.round(longSide! * (known.w / Math.max(known.w, known.h))),
        height: Math.round(longSide! * (known.h / Math.max(known.w, known.h))),
      }
    : undefined;
  return createPortal(
    <div
      className="lightbox"
      role="dialog"
      aria-modal="true"
      aria-label={`表情包预览，第 ${index + 1} 张，共 ${items.length} 张`}
      onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div className="lightbox-panel">
        <button type="button" className="lightbox-close" onClick={onClose} aria-label="关闭预览" autoFocus>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
        </button>

        <div className="lightbox-stage">
          <div className="lightbox-img-wrap" key={item.id}>
            <img
              src={asset(item.src)}
              alt={`表情包：由 ${item.sender} 发送最多，共出现 ${item.count} 次`}
              draggable={false}
              style={boxStyle}
              onLoad={(e) => {
                const el = e.currentTarget;
                setNatural({ id: item.id, w: el.naturalWidth, h: el.naturalHeight });
              }}
            />
          </div>
          <button type="button" className="lightbox-arrow arrow-prev" onClick={() => onNavigate((index - 1 + items.length) % items.length)} aria-label="上一张表情包">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14.5 5.5L8 12l6.5 6.5" /></svg>
          </button>
          <button type="button" className="lightbox-arrow arrow-next" onClick={() => onNavigate((index + 1) % items.length)} aria-label="下一张表情包">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9.5 5.5L16 12l-6.5 6.5" /></svg>
          </button>
          <span className="lightbox-counter">{String(index + 1).padStart(2, '0')} / {String(items.length).padStart(2, '0')}</span>
        </div>

        <aside className="lightbox-info">
          <span className="lightbox-kicker">茶馆表情包 · 精选 {String(index + 1).padStart(2, '0')}</span>
          <h3>被发了 <span className="gradient-text">{item.count}</span> 次</h3>
          <p className="lightbox-desc">
            这张表情包第一次出现在 {cnDate(item.firstDate)}。「{item.sender}」是它的头号爱好者，共发出 {item.senderCount} 次。
          </p>

          <div className="lightbox-senders">
            <span className="lightbox-label">谁在发它</span>
            {item.senders.map((s, i) => (
              <div className="lightbox-sender-row" key={s.name}>
                <span className="lightbox-sender-name">{s.name}</span>
                <span className="lightbox-sender-track"><i style={{ width: `${Math.max(8, (s.count / item.count) * 100)}%`, ['--i' as string]: i }} /></span>
                <span className="lightbox-sender-count">{s.count} 次</span>
              </div>
            ))}
          </div>

          <p className="lightbox-tip">按 ← → 方向键翻看，Esc 关闭。</p>
        </aside>
      </div>
    </div>,
    document.body,
  );
}

export default function Moments() {
  const { stats, quotes, gallery, bookmarks } = report;
  const { ref, inView } = useInView<HTMLElement>({ threshold: 0.04 });
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const tileRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const closeLightbox = useCallback(() => {
    const last = lightboxIndex;
    setLightboxIndex(null);
    if (last !== null) {
      window.setTimeout(() => tileRefs.current[last]?.focus(), 30);
    }
  }, [lightboxIndex]);

  const bookmarkDomains = useMemo(() => new Set(bookmarks.map((b) => b.domain)).size, [bookmarks]);
  const bookmarkSharers = useMemo(() => new Set(bookmarks.map((b) => b.sharer)).size, [bookmarks]);

  return (
    <section id="moments" ref={ref} className={`moments section ${inView ? 'is-inview' : ''}`}>
      <div className="moments-bg" aria-hidden="true">
        <span className="moments-orb orb-a" />
        <span className="moments-orb orb-b" />
      </div>
      <div className="container">
        <div className="moments-head">
          <div>
            <ChapterMark index="05" label="茶馆留影" tone="violet" />
            <h2>有些瞬间，<br /><span className="soft-text">值得再翻出来看。</span></h2>
          </div>
          <div className="moments-head-side">
            <p className="section-lead">
              被接住的话、反复使用的表情包，还有群友舍不得独吞的链接。
              它们不一定最重要，但拼在一起，就是这一年真实发生过的茶馆现场。
            </p>
            <div className="moments-tally" aria-label="本章内容数量">
              <span><strong>{quotes.length}</strong> 句话</span>
              <span><strong>{gallery.length}</strong> 张表情</span>
              <span><strong>{bookmarks.length}</strong> 条链接</span>
            </div>
          </div>
        </div>

        {quotes.length > 0 && (
          <div className="quotes-block">
            <div className="block-heading">
              <div>
                <p className="block-kicker"><span>05.1</span> 被接住的话</p>
                <h3>一句话，<span className="gradient-text">被回复了又回复。</span></h3>
              </div>
              <p className="block-note">
                按“被其他人直接回复的次数”排序。同一句话被不同的人接住，就成了茶馆里的一个小小名场面。
              </p>
            </div>

            <div className="quote-grid">
              {quotes.map((q, i) => (
                <article key={q.id} className={`quote-card quote-card-${i}`}>
                  <span className="quote-mark" aria-hidden="true">“</span>
                  <span className="quote-index" aria-hidden="true">{String(i + 1).padStart(2, '0')}</span>
                  <blockquote>{q.text}</blockquote>
                  {q.authorNote && <p className="quote-note">{q.authorNote}</p>}
                  <footer>
                    <div className="quote-author">
                      <span className="quote-avatar"><Avatar src={q.avatar} name={q.name} /></span>
                      <div>
                        <strong>{q.name}</strong>
                        <span>{cnDate(q.date)}</span>
                      </div>
                    </div>
                    <span className="quote-replies">
                      <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 5.5h12v8H9l-3.6 2.7v-2.7H4z" /></svg>
                      被回复 {q.replyCount} 次
                    </span>
                  </footer>
                </article>
              ))}
            </div>
          </div>
        )}

        <div className="section-divider" aria-hidden="true"><span /></div>

        <div className="gallery-block">
          <div className="block-heading gallery-heading">
            <div>
              <p className="block-kicker"><span>05.2</span> 表情包精选</p>
              <h3>不用打字，<span className="gradient-text">一个表情包就接住了。</span></h3>
            </div>
            <div className="gallery-meta">
              <p>这一年里，表情包一共被发出 <strong>{stats.stickerRefs}</strong> 次。这里挑出其中最常出现的 {gallery.length} 张，点开可以看是谁在发。</p>
              <span className="gallery-meta-hint">点按任意一张，打开大图与发送者名单</span>
            </div>
          </div>

          <div className="sticker-wall">
            {gallery.map((item, i) => (
              <button
                key={item.id}
                ref={(el) => { tileRefs.current[i] = el; }}
                type="button"
                className={`sticker-card tone-${STICKER_TONES[i % STICKER_TONES.length]}`}
                style={{ ['--i' as string]: i }}
                aria-label={`打开表情包预览：${item.sender} 发送最多，共出现 ${item.count} 次`}
                onClick={() => setLightboxIndex(i)}
              >
                <span className="sticker-img-wrap">
                  <img src={asset(item.src)} alt="" loading="lazy" decoding="async" draggable={false} />
                </span>
                <span className="sticker-caption">
                  <span className="sticker-sender">{item.sender}</span>
                  <span className="sticker-count">× {item.count}</span>
                </span>
                <span className="sticker-zoom" aria-hidden="true">
                  <svg viewBox="0 0 20 20"><path d="M8.5 3.5a5 5 0 103.2 8.9l4.1 4.1M8.5 6v5M6 8.5h5" /></svg>
                </span>
              </button>
            ))}
          </div>
        </div>

        <div className="section-divider" aria-hidden="true"><span /></div>

        <div className="bookmarks-layout">
          <div className="bookmarks-copy">
            <p className="block-kicker"><span>05.3</span> 舍不得独吞的链接</p>
            <h3>这些链接，<br /><span className="gradient-text">被留在了茶馆。</span></h3>
            <p className="section-lead">
              群友分享过很多东西。从带网址的分享卡片里，挑出了 {bookmarks.length} 条和茶馆气质最合拍的：
              有硬件、有代码、有 AI，也有一首 AI 翻唱。
            </p>
            <dl className="bookmarks-facts">
              <div><dt>精选链接</dt><dd>{bookmarks.length}<small> 条</small></dd></div>
              <div><dt>来自站点</dt><dd>{bookmarkDomains}<small> 个</small></dd></div>
              <div><dt>分享群友</dt><dd>{bookmarkSharers}<small> 位</small></dd></div>
            </dl>
            <p className="bookmarks-note">链接均来自群聊里的公开分享卡片，点击会在新窗口打开。</p>
          </div>

          <ol className="bookmark-list">
            {bookmarks.map((b, i) => (
              <li key={b.id} style={{ ['--i' as string]: i }}>
                <a className="bookmark-card" href={b.url} target="_blank" rel="noopener noreferrer">
                  <span className="bookmark-no">{String(i + 1).padStart(2, '0')}</span>
                  <span className="bookmark-main">
                    <span className="bookmark-domain">{b.domain}</span>
                    <strong className="bookmark-title">{b.title}</strong>
                    <span className="bookmark-meta">
                      <span className="bookmark-avatar"><Avatar src={b.sharerAvatar} name={b.sharer} /></span>
                      <span>{b.sharer}</span>
                      <i aria-hidden="true" />
                      <span>{cnDate(b.date)}</span>
                    </span>
                  </span>
                  <span className="bookmark-go" aria-hidden="true">
                    <svg viewBox="0 0 20 20"><path d="M6 14L14 6M7.5 6H14v6.5" /></svg>
                  </span>
                </a>
              </li>
            ))}
          </ol>
        </div>
      </div>

      {lightboxIndex !== null && (
        <Lightbox
          items={gallery}
          index={lightboxIndex}
          onClose={closeLightbox}
          onNavigate={(next) => setLightboxIndex(next)}
        />
      )}
    </section>
  );
}
