import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { cn } from '@/lib/utils';
import { MAX_GUESTS } from '../../../shared/schemas/booking';
import type { GuestRate } from '../api/types';
import { useSiteSettings } from '../contexts/SiteSettingsContext';
import { euro } from '../lib/stay';

export default function GuestSelect({ id, value, onChange, rates, className }: { id: string; value: string; onChange: (value: string) => void; rates: GuestRate[]; className?: string }) {
  const { t } = useSiteSettings();
  return <Select value={value} onValueChange={onChange}>
    <SelectTrigger id={id} className={cn('w-full data-[size=default]:h-12', className)}><SelectValue /></SelectTrigger>
    <SelectContent>{Array.from({ length: MAX_GUESTS }, (_, index) => {
      const count = index + 1;
      const rate = rates.find((item) => item.guests === count);
      return <SelectItem key={count} value={String(count)}>{count} {count === 1 ? t('person') : t('guests')}{rate ? ` · ${euro(rate.price)}` : ''}</SelectItem>;
    })}</SelectContent>
  </Select>;
}
