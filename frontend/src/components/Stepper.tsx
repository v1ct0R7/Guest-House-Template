import { Minus, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { ShopItem } from '../api/types';
import { useSiteSettings } from '../contexts/SiteSettingsContext';

export const MAX_PER_ITEM = 20;

export default function Stepper({ item, quantity, onQuantity }: { item: ShopItem; quantity: number; onQuantity: (item: ShopItem, quantity: number) => void }) {
  const { t } = useSiteSettings();
  return <span className="inline-flex shrink-0 items-center gap-0.5">
    <Button type="button" variant="outline" size="icon" className="rounded-full" onClick={() => onQuantity(item, quantity - 1)} disabled={!quantity} aria-label={`${t('removeOne')} ${item.name}`}><Minus /></Button>
    <output aria-live="polite" className="w-7 text-center text-sm font-semibold tabular-nums">{quantity}</output>
    <Button type="button" variant={quantity ? 'default' : 'outline'} size="icon" className="rounded-full" onClick={() => onQuantity(item, quantity + 1)} disabled={quantity >= MAX_PER_ITEM} aria-label={`${t('addOne')} ${item.name}`}><Plus /></Button>
  </span>;
}
