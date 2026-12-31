import { useCallback, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useEscape, useScrollLock } from '../hooks';
import { generatePoster } from '../lib/poster';
import { asset, fmt, report } from '../lib/report';
import { ChapterMark } from './ChapterMark';

interface PosterResult {
  dataUrl: string;
  blob: Blob;
}

function PosterModal({ onClose }: { onClose: () => void }) {
  const { meta, stats } = report;
  const [poster, setPoster] = useState<PosterResult | null>(null);
  const [status, setStatus] = useState<'loading' | 'done' | 'error'>('loading');
  const [error, setError] = useState('');
  useScrollLock(true);
  useEscape(true, onClose);

  const generate = useCallback(async () => {
    setStatus('loading');
    setError('');
    try {
      const result = await generatePoster();
      setPoster(result);
      setStatus('done');
    } catch (err) {
      setError(err instanceof Error ? err.message : '海报生成失败，请稍后再试。');
      setStatus('error');
    }
  }, []);

  useEffect(() => { generate(); }, [generate]);

  const download = () => {
    if (!poster) return;
    const url = URL.createObjectURL(poster.blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${meta.groupName.replace(/\s+/g, '')}-${meta.year}年度报告.png`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 4000);
  };

  return createPortal(
    <div
      className="poster-modal"
      role="dialog"
      aria-modal="true"
      aria-labelledby="poster-modal-title"
      onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div className="poster-panel">
        <div className="poster-preview">
          <div className="poster-preview-glow" aria-hidden="true" />
          {status === 'loading' && (
            <div className="poster-loading" role="status" aria-live="polite">
              <span className="poster-loader" aria-hidden="true"><i /><i /><i /></span>
              <strong>正在冲泡海报…</strong>
              <span>把 {fmt.format(stats.humanMessages)} 句发言、{stats.peopleCount} 位群友和年度热词画进一张图里。</span>
            </div>
          )}
          {status === 'error' && (
            <div className="poster-error" role="alert">
              <strong>海报没有生成成功</strong>
              <span>{error}</span>
              <button type="button" className="btn btn-ghost btn-small" onClick={generate}>再试一次</button>
            </div>
          )}
          {status === 'done' && poster && (
            <img
              className="poster-image"
              src={poster.dataUrl}
              alt={`${meta.groupName} ${meta.year} 年度报告海报：${fmt.format(stats.humanMessages)} 句真人发言，${stats.activeDays} 个有消息的日子，${stats.peopleCount} 位群友`}
            />
          )}
        </div>

        <div className="poster-info">
          <button type="button" className="poster-close" onClick={onClose} aria-label="关闭海报预览" autoFocus>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
          </button>
          <span className="poster-kicker">自动生成 · 1080 × 1440 · PNG</span>
          <h3 id="poster-modal-title">把这一壶，<br /><span className="gradient-text">装进一张海报。</span></h3>
          <p className="poster-desc">
            海报按当前完整数据实时绘制，无需手动排版。保存下来，发到群里就是这一年的纪念。
          </p>
          <ul className="poster-points">
            <li><i aria-hidden="true" />群头像与年度主题</li>
            <li><i aria-hidden="true" />真人发言总量与关键数字</li>
            <li><i aria-hidden="true" />发言前三的群友与头像</li>
            <li><i aria-hidden="true" />高频词、名场面与年度头衔</li>
          </ul>
          <div className="poster-actions">
            <button type="button" className="btn btn-primary" onClick={download} disabled={!poster || status !== 'done'}>
              <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 3v9m0 0l-3.5-3.5M10 12l3.5-3.5M4 15.5h12" /></svg>
              保存海报
            </button>
          </div>
          <p className="poster-tip">手机端若没有自动下载，可以长按（或右键）左侧海报，选择“保存图片”。</p>
        </div>
      </div>
    </div>,
    document.body,
  );
}

export default function Closing() {
  const { meta, stats } = report;
  const [posterOpen, setPosterOpen] = useState(false);
  const generatedLabel = new Date(meta.generatedAt).toLocaleDateString('zh-CN', {
    timeZone: 'Asia/Shanghai', year: 'numeric', month: '2-digit', day: '2-digit',
  }).replace(/\//g, '.');
  const ledger: Array<[string, string]> = [
    ...(stats.excludedOutOfYear > 0
      ? [['原始导出记录', `${fmt.format(stats.exportRecords)} 条（含 ${fmt.format(stats.excludedOutOfYear)} 条非 ${meta.year} 年系统 / Q 群管家，未计入）`] as [string, string]]
      : [['原始导出记录', `${fmt.format(stats.exportRecords || stats.totalRecords)} 条`] as [string, string]]),
    [`${meta.year} 年记录`, `${fmt.format(stats.totalRecords)} 条`],
    ...(stats.mergedYearEndMessages > 0
      ? [[`${stats.mergedYearEndSourceDate} 并入 1 月 1 日`, `${fmt.format(stats.mergedYearEndMessages)} 条真人发言`] as [string, string]]
      : []),
    ['真人发言', `${fmt.format(stats.humanMessages)} 条`],
    ['系统消息 / 撤回提示', `${fmt.format(stats.systemMessages)} 条`],
    ['Q 群管家', `${stats.botMessages} 条`],
    ['图片元素', `${fmt.format(stats.imageRefs)} 次（表情包 ${stats.stickerRefs} / 照片 ${stats.photoRefs}）`],
    ['转发消息', `${stats.forwards} 条`],
    ['文件 / 视频', `${stats.files} / ${stats.videos} 条`],
  ];

  const backToTop = () => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' });
  };

  return (
    <section id="closing" className="closing">
      <div className="closing-bg" aria-hidden="true">
        <span className="closing-watermark">{meta.year}</span>
        <div className="closing-glow glow-a" />
        <div className="closing-glow glow-b" />
        <div className="closing-grid" />
      </div>

      <div className="container">
        <div className="closing-stage">
          <div className="closing-chip" aria-hidden="true">
            <span className="closing-chip-ring ring-1" />
            <span className="closing-chip-ring ring-2" />
            <span className="closing-chip-glow" />
            <span className="closing-chip-frame">
              <img src={asset('media/avatar-group.webp')} alt="" loading="lazy" />
            </span>
          </div>

          <ChapterMark index="06" label="收盏" tone="violet" />
          <h2 className="closing-title">茶馆不散，<br /><span className="gradient-text">明年再续一盏。</span></h2>
          <p className="closing-lead">
            从 {meta.startDate.replaceAll('-', '.')} 到 {meta.endDate.replaceAll('-', '.')}，{fmt.format(stats.humanMessages)} 句发言、{stats.activeDays} 个亮灯的日子，被收进这一页。
            谢谢每一位来坐坐的群友，也谢谢每一句接住彼此的话。
          </p>

          <div className="closing-actions">
            <button type="button" className="btn btn-primary btn-large" onClick={() => setPosterOpen(true)}>
              <svg viewBox="0 0 20 20" aria-hidden="true"><rect x="3" y="4" width="14" height="12" rx="2.5" /><circle cx="7.5" cy="8.5" r="1.4" /><path d="M3.5 14l4-3.5 3 2.5 2.5-2 3.5 3" /></svg>
              生成年度海报
            </button>
            <button type="button" className="btn btn-ghost btn-large" onClick={backToTop}>
              回到开头
              <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 15V5m0 0L5.5 9.5M10 5l4.5 4.5" /></svg>
            </button>
          </div>

          <p className="closing-edition">
            <span className="signal-icon" aria-hidden="true"><i /><i /><i /><i /></span>
            <span>{meta.groupName} · {meta.year}</span>
          </p>
        </div>

        <div className="colophon">
          <div className="colophon-ledger">
            <span className="colophon-kicker">数据账本</span>
            <h3>
              {stats.mergedYearEndMessages > 0
                ? `从 ${fmt.format(stats.totalRecords)} 条 ${meta.year} 年记录和并入的 ${fmt.format(stats.mergedYearEndMessages)} 条跨年消息里，留下 ${fmt.format(stats.humanMessages)} 句真人发言`
                : `从 ${fmt.format(stats.totalRecords)} 条 ${meta.year} 年记录里，留下 ${fmt.format(stats.humanMessages)} 句真人发言`}
            </h3>
            <dl>
              {ledger.map(([label, value]) => (
                <div key={label}>
                  <dt>{label}</dt>
                  <dd>{value}</dd>
                </div>
              ))}
            </dl>
            <p className="colophon-source">
              导出生成于 {generatedLabel}（北京时间） · 仅展示群名片或昵称，不包含 QQ 号与真实姓名。
            </p>
          </div>
        </div>
      </div>

      <footer className="site-footer">
        <div className="container footer-inner">
          <div className="footer-brand">
            <span className="footer-chip"><img src={asset('media/avatar-group.webp')} alt="" loading="lazy" /></span>
            <div>
              <strong>{meta.groupName}</strong>
              <span>信号满格 · 一壶 {meta.year}</span>
            </div>
          </div>
          <p className="footer-meta">{meta.year} 年度报告 · {meta.periodShort}</p>
        </div>
      </footer>

      {posterOpen && <PosterModal onClose={() => setPosterOpen(false)} />}
    </section>
  );
}
