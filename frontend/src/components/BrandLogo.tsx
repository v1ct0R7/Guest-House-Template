import { cn } from '@/lib/utils';
import { site } from '../config/site';

/** The house mark plus the property name in italic lettering. */
export default function BrandLogo({ className }: { className?: string }) {
  return <span className={cn('inline-flex items-center gap-2.5', className)}>
    <svg viewBox="0 0 64 64" className="size-9 shrink-0" fill="none" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M6 30 32 8l26 22M45 19v-8h6v13M12 26v30h40V26" stroke="currentColor" strokeWidth="4" />
      <path d="M26 56V38h12v18" className="stroke-highlight" strokeWidth="3.6" />
    </svg>
    <span className="font-sign text-[1.45rem] leading-none font-bold tracking-tight whitespace-nowrap italic">{site.name}</span>
  </span>;
}
