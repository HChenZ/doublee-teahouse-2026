interface ChapterMarkProps {
  index: string;
  label: string;
  tone?: 'cyan' | 'violet';
}

export function ChapterMark({ index, label, tone = 'cyan' }: ChapterMarkProps) {
  return (
    <p className={`chapter-mark tone-${tone}`}>
      <span className="chapter-index">{index}</span>
      <span className="chapter-line" aria-hidden="true" />
      <span className="chapter-label">{label}</span>
    </p>
  );
}
