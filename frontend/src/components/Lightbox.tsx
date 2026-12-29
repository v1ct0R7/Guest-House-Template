import { useEffect, useRef } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { cn } from '@/lib/utils';
import { useSiteSettings } from '../contexts/SiteSettingsContext';

export type LightboxImage = { src: string; alt: string; thumb: string };

/** Photo viewer popup with ←/→ browsing and a thumbnail strip. */
export default function Lightbox({ images, index, onClose, onIndex }: {
  images: LightboxImage[];
  index: number | null;
  onClose: () => void;
  onIndex: (index: number) => void;
}) {
  const { t } = useSiteSettings();
  const stripRef = useRef<HTMLDivElement>(null);
  const image = index === null ? undefined : images[index];
  const go = (step: number) => index !== null && onIndex((index + step + images.length) % images.length);

  useEffect(() => {
    const strip = stripRef.current;
    const active = strip?.querySelector<HTMLElement>('[aria-current]');
    if (strip && active) strip.scrollLeft = active.offsetLeft - strip.clientWidth / 2 + active.clientWidth / 2;
  }, [index]);

  return <Dialog open={Boolean(image)} onOpenChange={(open) => !open && onClose()}>
    {image && index !== null && <DialogContent closeLabel={t('close')} aria-describedby={undefined} className="gap-0 overflow-hidden border-0 bg-ink p-0 text-ink-foreground sm:max-w-5xl"
      onKeyDown={(event) => { if (event.key === 'ArrowRight') go(1); if (event.key === 'ArrowLeft') go(-1); }}>
      <div className="relative">
        <img src={image.src} alt={image.alt} className="h-[min(68dvh,44rem)] w-full object-contain" />
        <Button variant="secondary" size="icon-lg" className="absolute top-1/2 left-3 -translate-y-1/2 rounded-full" aria-label={t('previous')} onClick={() => go(-1)}><ChevronLeft /></Button>
        <Button variant="secondary" size="icon-lg" className="absolute top-1/2 right-3 -translate-y-1/2 rounded-full" aria-label={t('next')} onClick={() => go(1)}><ChevronRight /></Button>
      </div>
      <div className="flex items-center justify-between gap-4 px-4 py-3 text-sm">
        <DialogTitle className="text-sm leading-normal font-medium">{image.alt}</DialogTitle>
        <span className="shrink-0 text-ink-muted tabular-nums">{index + 1} / {images.length}</span>
      </div>
      <div ref={stripRef} className="relative flex gap-2 overflow-x-auto p-4 pt-1">
        {images.map((item, position) => <button key={item.src} type="button" aria-current={position === index || undefined} aria-label={`${t('viewPhoto')} ${position + 1}`} onClick={() => onIndex(position)}
          className={cn('h-14 w-20 shrink-0 overflow-hidden rounded-md opacity-55 transition-opacity outline-none hover:opacity-100 focus-visible:ring-2 focus-visible:ring-highlight', position === index && 'opacity-100 ring-2 ring-highlight')}>
          <img src={item.thumb} alt="" loading="lazy" className="size-full object-cover" />
        </button>)}
      </div>
    </DialogContent>}
  </Dialog>;
}
