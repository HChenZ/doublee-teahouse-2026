import { useEffect, useState } from 'react';
import { asset } from '../lib/report';

interface AvatarProps {
  src?: string | null;
  name: string;
  className?: string;
  alt?: string;
  eager?: boolean;
}

export default function Avatar({ src, name, className = '', alt, eager = false }: AvatarProps) {
  const [failed, setFailed] = useState(false);
  useEffect(() => { setFailed(false); }, [src]);
  if (!src || failed) {
    return (
      <span className={`avatar-fallback ${className}`} aria-hidden="true">
        {name.trim().slice(0, 1) || '茶'}
      </span>
    );
  }
  return (
    <img
      className={`avatar-img ${className}`}
      src={asset(src)}
      alt={alt ?? `${name} 的头像`}
      loading={eager ? 'eager' : 'lazy'}
      decoding="async"
      draggable={false}
      onError={() => setFailed(true)}
    />
  );
}
