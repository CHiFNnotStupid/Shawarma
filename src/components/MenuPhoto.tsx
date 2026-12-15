import { useState } from 'react';

export function MenuPhoto({
  src,
  alt,
  className = '',
}: {
  src: string;
  alt: string;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div className={`menu-photo-placeholder ${className}`} aria-label={alt}>
        <span className="muted small">Нет фото</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading="lazy"
      className={`menu-photo ${className}`}
      onError={() => setFailed(true)}
    />
  );
}
