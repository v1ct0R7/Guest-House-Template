import { useEffect, useRef, type ReactNode } from 'react';
import { useSiteSettings } from '../contexts/SiteSettingsContext';

export type LightboxImage = { src: string; alt: string; caption?: string; thumb?: string };

/** Shared popup shell: centered card, Esc / click outside closes, focus returns afterwards. */
export function Popup({ label, onClose, className = '', children }: { label: string; onClose: () => void; className?: string; children: ReactNode }) {
  const { t } = useSiteSettings();
  const closeRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const previousFocus = document.activeElement as HTMLElement | null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeRef.current?.focus();
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => { window.removeEventListener('keydown', onKey); document.body.style.overflow = previousOverflow; previousFocus?.focus(); };
  }, [onClose]);
  return <div className="popup-backdrop" onClick={onClose}>
    <div className={`popup-card ${className}`} role="dialog" aria-modal="true" aria-label={label} onClick={(event) => event.stopPropagation()}>
      <button ref={closeRef} className="popup-close" onClick={onClose} aria-label={t('close')}>×</button>
      {children}
    </div>
  </div>;
}

/** Photo viewer popup with ←/→ browsing and a thumbnail strip. */
export default function Lightbox({ images, index, onClose, onIndex }: {
  images: LightboxImage[];
  index: number | null;
  onClose: () => void;
  onIndex: (index: number) => void;
}) {
  const { t } = useSiteSettings();
  const stripRef = useRef<HTMLDivElement>(null);
  const open = index !== null && images.length > 0;
  const many = images.length > 1;
  const go = (step: number) => index !== null && onIndex((index + step + images.length) % images.length);

  useEffect(() => {
    if (!open || !many) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'ArrowRight') go(1);
      if (event.key === 'ArrowLeft') go(-1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });
  useEffect(() => {
    const strip = stripRef.current;
    const active = strip?.querySelector<HTMLElement>('.active');
    if (strip && active) strip.scrollLeft = active.offsetLeft - strip.clientWidth / 2 + active.clientWidth / 2;
  }, [index]);

  if (!open || index === null) return null;
  const image = images[index];
  return <Popup label={image.alt} onClose={onClose} className="lightbox-card">
    <div className="lightbox-stage">
      <img src={image.src} alt={image.alt} />
      {many && <>
        <button className="lightbox-nav prev" aria-label={t('previous')} onClick={() => go(-1)}>‹</button>
        <button className="lightbox-nav next" aria-label={t('next')} onClick={() => go(1)}>›</button>
      </>}
    </div>
    <div className="lightbox-caption"><span>{image.caption || image.alt}</span>{many && <small>{index + 1} / {images.length}</small>}</div>
    {many && images.some((item) => item.thumb) && <div className="lightbox-strip" ref={stripRef}>
      {images.map((item, position) => <button key={item.src} className={position === index ? 'active' : ''} onClick={() => onIndex(position)} aria-label={`${t('viewPhoto')} ${position + 1}`}>
        <img src={item.thumb || item.src} alt="" loading="lazy" />
      </button>)}
    </div>}
  </Popup>;
}
