import { useEffect, useMemo, useState } from 'react';
import {
  Baby, BedDouble, Beer, Cookie, CupSoda, Gift, IceCreamCone, ImageIcon, Mail, MapPin, Phone, ShoppingBag, ShowerHead, SquareParking, Snowflake,
  Sofa, Star, Sun, Tv, WashingMachine, type LucideIcon
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { Field, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { getRooms, getShopItems } from '../api';
import type { GuestRate, ShopItem } from '../api/types';
import { useSiteSettings } from '../contexts/SiteSettingsContext';
import { mapUrl, site, whatsappUrl } from '../config/site';
import BrandLogo from '../components/BrandLogo';
import GuestSelect from '../components/GuestSelect';
import Lightbox, { type LightboxImage } from '../components/Lightbox';
import Stepper from '../components/Stepper';
import { featured, gallery, galleryCategories, heroPhoto, type GalleryCategory } from '../data/gallery';
import { checkOutFor, euro, isoDay } from '../lib/stay';
import { cn } from '../lib/utils';

const shopCategories = [
  ['drinks', 'drinks'], ['beer-wine', 'beerWine'], ['snacks', 'snacks'],
  ['ice-cream', 'iceCream'], ['local', 'localFinds'], ['all', 'everything']
] as const;

const placeGroups = [
  { group: 'tirana', places: [['neighborhood', 'neighborhoodDescription'], ['bunkArt', 'bunkArtDescription'], ['dajti', 'dajtiDescription']] },
  { group: 'albania', places: [['berat', 'beratDescription'], ['riviera', 'rivieraDescription']] }
] as const;

const amenities = [
  [BedDouble, 'bedrooms'], [Sofa, 'livingKitchen'], [ShowerHead, 'bathroomShower'], [SquareParking, 'courtyardParking'],
  [Snowflake, 'airCon'], [WashingMachine, 'washer'], [Tv, 'tv'], [Baby, 'babyCot'], [Sun, 'patio']
] as const;

const categoryIcons: Record<string, LucideIcon> = { 'beer-wine': Beer, snacks: Cookie, 'ice-cream': IceCreamCone, local: Gift };

export type CartLine = { item: ShopItem; quantity: number };

function ProductIcon({ item, className }: { item: ShopItem; className?: string }) {
  const Icon = categoryIcons[item.category || ''] || CupSoda;
  return <Icon aria-hidden="true" className={className} />;
}

function Filters({ label, value, onChange, options }: { label: string; value: string; onChange: (value: string) => void; options: { id: string; label: string; count?: number }[] }) {
  return <ToggleGroup type="single" spacing={2} variant="outline" aria-label={label} value={value} onValueChange={(next) => next && onChange(next)} className="w-full flex-wrap">
    {options.map((option) => <ToggleGroupItem key={option.id} value={option.id} className="h-10 rounded-full px-4 data-[state=on]:border-primary data-[state=on]:bg-primary data-[state=on]:text-primary-foreground">
      {option.label}{option.count !== undefined && <span className="text-xs tabular-nums opacity-75">{option.count}</span>}
    </ToggleGroupItem>)}
  </ToggleGroup>;
}

export default function Home({ cart, onQuantity, onViewCart }: {
  cart: CartLine[];
  onQuantity: (item: ShopItem, quantity: number) => void;
  onViewCart: () => void;
}) {
  const [rates, setRates] = useState<GuestRate[]>([]);
  const [shop, setShop] = useState<ShopItem[]>([]);
  const [checkIn, setCheckIn] = useState(isoDay(7));
  const [checkOut, setCheckOut] = useState(isoDay(10));
  const [guests, setGuests] = useState('2');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [shopCategory, setShopCategory] = useState('drinks');
  const [photoCategory, setPhotoCategory] = useState<GalleryCategory | 'all'>('all');
  const [viewerIndex, setViewerIndex] = useState<number | null>(null);
  const [product, setProduct] = useState<ShopItem | null>(null);
  const { t } = useSiteSettings();
  const tourismUrl = import.meta.env.VITE_TOURISM_URL;

  useEffect(() => {
    Promise.all([getRooms(), getShopItems()])
      .then(([roomData, shopData]) => { setRates(roomData.rates || []); setShop(shopData.items); })
      .catch((reason) => setError(reason instanceof Error ? reason.message : 'The latest details are not available right now.'))
      .finally(() => setLoading(false));
  }, []);

  const categoryLabel = (category: GalleryCategory) => t(galleryCategories.find(([id]) => id === category)![1]);
  const galleryImages = useMemo<LightboxImage[]>(() => gallery.map((photo) => ({ src: photo.src, thumb: photo.thumb, alt: `${site.name} — ${categoryLabel(photo.category)}` })), [t]);
  const visiblePhotos = photoCategory === 'all' ? gallery : gallery.filter((photo) => photo.category === photoCategory);
  const openPhoto = (id: string) => setViewerIndex(gallery.findIndex((photo) => photo.id === id));

  const visibleShop = shopCategory === 'all' ? shop : shop.filter((item) => item.category === shopCategory);
  const quantityOf = (id: string) => cart.find((line) => line.item.id === id)?.quantity || 0;
  const cartCount = cart.reduce((sum, line) => sum + line.quantity, 0);
  const cartTotal = cart.reduce((sum, line) => sum + line.item.price * line.quantity, 0);
  const bookingLink = `/booking?${new URLSearchParams({ checkIn, checkOut, guests })}`;
  const minRate = rates.length ? Math.min(...rates.map((rate) => rate.price)) : 40;

  return <>
    <main>
      <section className="bg-ink pb-24 text-ink-foreground sm:pb-28">
        <div className="page grid items-center gap-10 pt-10 lg:grid-cols-[1.1fr_1fr] lg:gap-16 lg:pt-14">
          <div>
            <h1 className="text-[clamp(2.5rem,1.6rem+4vw,4.5rem)] leading-[1.04] font-bold tracking-[-0.035em]">{t('heroTitle')}</h1>
            <p className="mt-6 max-w-[34rem] text-lg leading-relaxed text-ink-muted">{t('heroDescription')}</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button asChild variant="highlight" size="lg"><Link to="/booking">{t('findStay')}</Link></Button>
              <Button asChild variant="outline" size="lg" className="border-white/30 bg-transparent text-ink-foreground hover:bg-ink-raised hover:text-ink-foreground dark:border-white/30 dark:bg-transparent dark:hover:bg-ink-raised"><Link to="/#stays">{t('exploreRooms')}</Link></Button>
            </div>
            <ul className="mt-8 flex flex-wrap gap-x-7 gap-y-2 text-sm text-ink-muted">
              <li className="flex items-center gap-2"><Star aria-hidden="true" className="size-4 fill-highlight text-highlight" />{t('goodStays')}</li>
              <li className="flex items-center gap-2"><MapPin aria-hidden="true" className="size-4 text-highlight" />{site.city}, {site.country}</li>
            </ul>
          </div>
          <figure className="relative">
            <img src={heroPhoto} alt={site.name} className="h-72 w-full rounded-2xl object-cover object-[50%_32%] sm:h-96 lg:h-[29rem]" />
            <figcaption className="absolute inset-x-0 bottom-0 rounded-b-2xl bg-linear-to-t from-ink via-ink/70 to-transparent p-5 pt-20">
              <strong className="block font-semibold">{t('heroNoteTitle')}</strong>
              <span className="text-sm text-white/85">{t('upToSix')} · {t('fromPrice')} {euro(minRate)} {t('night')}</span>
            </figcaption>
          </figure>
        </div>
      </section>

      <div className="page relative -mt-14">
        <Card className="py-5 shadow-lg shadow-ink/10">
          <CardContent className="grid items-end gap-4 px-5 sm:grid-cols-3 lg:grid-cols-[1fr_1fr_1fr_auto]">
            <Field><FieldLabel htmlFor="stay-in">{t('checkIn')}</FieldLabel><Input id="stay-in" type="date" className="h-12" value={checkIn} min={isoDay(0)} onChange={(event) => { setCheckIn(event.target.value); setCheckOut(checkOutFor(event.target.value, checkOut)); }} /></Field>
            <Field><FieldLabel htmlFor="stay-out">{t('checkOut')}</FieldLabel><Input id="stay-out" type="date" className="h-12" value={checkOut} min={checkIn ? isoDay(1, checkIn) : undefined} onChange={(event) => setCheckOut(event.target.value)} /></Field>
            <Field><FieldLabel htmlFor="stay-guests">{t('guestCount')}</FieldLabel><GuestSelect id="stay-guests" value={guests} onChange={setGuests} rates={rates} /></Field>
            <Button asChild size="lg" className="sm:col-span-3 lg:col-span-1"><Link to={bookingLink}>{t('seeAvailability')}</Link></Button>
          </CardContent>
        </Card>
      </div>

      <section className="page py-20 lg:py-24" id="stays">
        <h2 className="section-title">{t('apartmentTitle')}</h2>
        <p className="mt-3 max-w-[42rem] text-lg leading-relaxed text-muted-foreground">{t('apartmentSubtitle')}</p>

        <div className="mt-10 grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
          <div className="grid auto-rows-[8rem] grid-cols-2 gap-2 overflow-hidden rounded-2xl sm:auto-rows-[13.5rem] sm:grid-cols-4 lg:auto-rows-[minmax(13.5rem,1fr)]">
            {featured.map((photo, index) => <button key={photo.id} type="button" onClick={() => openPhoto(photo.id)} aria-label={`${t('viewPhoto')}: ${categoryLabel(photo.category)}`}
              className={cn('group relative min-h-0 cursor-zoom-in overflow-hidden bg-muted outline-none focus-visible:ring-4 focus-visible:ring-highlight focus-visible:ring-inset', index === 0 && 'col-span-2 row-span-2')}>
              <img src={index === 0 ? photo.src : photo.thumb} alt="" loading={index === 0 ? 'eager' : 'lazy'} className="absolute inset-0 size-full object-cover transition-transform duration-500 group-hover:scale-[1.03] group-focus-visible:opacity-80" />
              {index === featured.length - 1 && <span className="absolute inset-0 grid place-content-center justify-items-center gap-1 bg-ink/60 p-2 text-center text-sm font-semibold text-white"><ImageIcon aria-hidden="true" className="size-5" />{t('viewAllPhotos')}</span>}
            </button>)}
          </div>
          <Card className="gap-4">
            <CardHeader><CardTitle className="text-lg">{t('priceTitle')}</CardTitle><CardDescription>{t('priceNote')}</CardDescription></CardHeader>
            <CardContent className="flex-1">
              {loading ? <div className="grid gap-3" aria-busy="true">{Array.from({ length: 6 }, (_, index) => <Skeleton key={index} className="h-7" />)}</div>
                : error ? <Alert variant="destructive"><AlertDescription>{error}</AlertDescription></Alert>
                  : <ul className="divide-y">{rates.map((rate) => <li key={rate.guests} className="flex items-baseline justify-between py-2">
                    <span className="text-muted-foreground">{rate.guests} {rate.guests === 1 ? t('person') : t('guests')}</span><strong className="text-lg tabular-nums">{euro(rate.price)}</strong>
                  </li>)}</ul>}
            </CardContent>
            <CardFooter><Button asChild variant="highlight" size="lg" className="w-full"><Link to={bookingLink}>{t('bookStay')}</Link></Button></CardFooter>
          </Card>
        </div>

        <ul className="mt-10 grid grid-cols-1 gap-x-8 gap-y-5 border-y py-8 min-[26rem]:grid-cols-2 md:grid-cols-3">
          {amenities.map(([Icon, key]) => <li key={key} className="flex items-center gap-3 font-medium"><Icon aria-hidden="true" className="size-5 shrink-0 text-primary" strokeWidth={1.75} />{t(key)}</li>)}
        </ul>

        <div className="mt-10 grid gap-5">
          <Filters label={t('photos')} value={photoCategory} onChange={(value) => setPhotoCategory(value as GalleryCategory | 'all')}
            options={[{ id: 'all', label: t('everything'), count: gallery.length }, ...galleryCategories.map(([id, key]) => ({ id, label: t(key), count: gallery.filter((photo) => photo.category === id).length }))]} />
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 lg:grid-cols-7">{visiblePhotos.map((photo) => <button key={photo.id} type="button" onClick={() => openPhoto(photo.id)} aria-label={`${t('viewPhoto')}: ${categoryLabel(photo.category)}`}
            className="group aspect-square cursor-zoom-in overflow-hidden rounded-lg bg-muted outline-none focus-visible:ring-[3px] focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background">
            <img src={photo.thumb} alt="" loading="lazy" className="size-full object-cover transition-transform duration-500 group-hover:scale-105" />
          </button>)}</div>
        </div>
      </section>

      <section className="bg-muted py-20 lg:py-24" id="shop">
        <div className="page">
          <h2 className="section-title">{t('shopTitle')}</h2>
          <p className="mt-3 max-w-[42rem] text-lg leading-relaxed text-muted-foreground">{t('shopDescription')}</p>
          <div className="mt-8"><Filters label={t('shop')} value={shopCategory} onChange={setShopCategory} options={shopCategories.map(([id, key]) => ({ id, label: t(key) }))} /></div>
          {loading ? <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3" aria-busy="true">{Array.from({ length: 6 }, (_, index) => <Skeleton key={index} className="h-21 rounded-xl" />)}</div>
            : <ul className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{visibleShop.map((item) => {
              const quantity = quantityOf(item.id);
              return <li key={item.id}><Card className={cn('flex-row items-center gap-3 p-3 pr-4 shadow-none', quantity > 0 && 'border-primary ring-1 ring-primary')}>
                <button type="button" onClick={() => setProduct(item)} aria-label={`${t('viewPhoto')}: ${item.name}`} className="flex min-w-0 flex-1 items-center gap-3 rounded-md text-left outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50">
                  <span className="relative grid size-14 shrink-0 place-items-center overflow-hidden rounded-lg bg-secondary text-secondary-foreground">
                    <ProductIcon item={item} className="size-6" />
                    {item.image && <img src={item.image} alt="" loading="lazy" className="absolute inset-0 size-full bg-card object-cover" onError={(event) => { event.currentTarget.hidden = true; }} />}
                  </span>
                  <span className="min-w-0"><strong className="line-clamp-2 leading-snug font-semibold">{item.name}</strong>
                    <span className="text-sm text-muted-foreground"><span className="font-semibold text-foreground tabular-nums">{euro(item.price)}</span>{item.size && ` · ${item.size}`}</span></span>
                </button>
                <Stepper item={item} quantity={quantity} onQuantity={onQuantity} />
              </Card></li>;
            })}</ul>}
          <Card className="mt-6 flex-col items-stretch justify-between gap-4 p-5 sm:flex-row sm:items-center">
            <p className="text-muted-foreground">{t('cashOnly')}</p>
            <div className="flex flex-wrap items-center justify-between gap-x-5 gap-y-3 sm:shrink-0">
              <span className={cartCount ? undefined : 'text-sm text-muted-foreground'}>{cartCount ? <>{t('cartTotal')} <strong className="ml-1 text-xl tabular-nums">{euro(cartTotal)}</strong></> : t('pickWithPlus')}</span>
              <Button size="lg" onClick={onViewCart} disabled={!cartCount}><ShoppingBag />{t('placeOrder')}{cartCount ? ` (${cartCount})` : ''}</Button>
            </div>
          </Card>
        </div>
      </section>

      <section className="page py-20 lg:py-24" id="discover">
        <h2 className="section-title">{t('discoverTitle')}</h2>
        <p className="mt-3 max-w-[42rem] text-lg leading-relaxed text-muted-foreground">{t('discoverSubtitle')}</p>
        <div className="mt-10 grid gap-10">{placeGroups.map(({ group, places }) => <div key={group} className="grid gap-6 border-t pt-8 lg:grid-cols-[14rem_1fr]">
          <h3 className="text-xl font-bold tracking-tight">{t(group)}</h3>
          <ul className="grid gap-x-10 gap-y-7 sm:grid-cols-2 xl:grid-cols-3">{places.map(([title, description]) => <li key={title}>
            <h4 className="font-semibold">{t(title)}</h4><p className="mt-1.5 leading-relaxed text-muted-foreground">{t(description)}</p>
          </li>)}</ul>
        </div>)}</div>
        <div className="mt-10">{tourismUrl
          ? <Button asChild variant="outline" size="lg"><a href={tourismUrl} target="_blank" rel="noreferrer">{t('tourismLink')}</a></Button>
          : <Badge variant="secondary" className="px-3 py-1.5 text-sm whitespace-normal">{t('comingSoon')}</Badge>}</div>
      </section>

      <section className="bg-ink py-20 text-ink-foreground" id="contact">
        <div className="page grid gap-10 lg:grid-cols-[1fr_1.4fr] lg:items-center">
          <h2 className="section-title">{t('contactTitle')}</h2>
          <address className="grid gap-8 not-italic sm:grid-cols-2">
            <div className="flex gap-4"><MapPin aria-hidden="true" className="mt-1 size-5 shrink-0 text-highlight" /><div className="grid gap-1.5">
              <span className="text-sm text-ink-muted">{t('address')}</span><span className="text-lg font-semibold">{site.address}</span>
              <a className="w-fit text-highlight underline-offset-4 hover:underline" href={mapUrl} target="_blank" rel="noreferrer">{t('map')}</a></div></div>
            <div className="flex min-w-0 gap-4"><Mail aria-hidden="true" className="mt-1 size-5 shrink-0 text-highlight" /><div className="grid min-w-0 content-start gap-1.5">
              <span className="text-sm text-ink-muted">{t('email')}</span><a className="text-lg font-semibold break-words underline-offset-4 hover:underline" href={`mailto:${site.email}`}>{site.email}</a></div></div>
            <div className="flex min-w-0 gap-4"><Phone aria-hidden="true" className="mt-1 size-5 shrink-0 text-highlight" /><div className="grid min-w-0 content-start gap-1.5">
              <span className="text-sm text-ink-muted">WhatsApp</span><a className="text-lg font-semibold underline-offset-4 hover:underline" href={whatsappUrl} target="_blank" rel="noreferrer">{site.phoneDisplay}</a></div></div>
          </address>
        </div>
      </section>
    </main>
    <footer className="border-t border-white/10 bg-ink text-ink-foreground"><div className="page flex flex-wrap items-center justify-between gap-4 py-7"><Link to="/" aria-label={site.name}><BrandLogo /></Link><span className="text-sm text-ink-muted">© {new Date().getFullYear()} {site.name}</span></div></footer>

    <Dialog open={Boolean(product)} onOpenChange={(open) => !open && setProduct(null)}>
      {product && <DialogContent closeLabel={t('close')} aria-describedby={undefined} className="gap-0 overflow-hidden p-0 sm:max-w-md">
        {product.image
          ? <img src={product.image} alt={product.name} className="aspect-square w-full object-cover" />
          : <div className="grid aspect-[4/3] place-content-center justify-items-center gap-3 bg-secondary text-secondary-foreground"><ProductIcon item={product} className="size-14" /><span className="text-sm">{t('noPhotoYet')}</span></div>}
        <div className="flex items-center justify-between gap-4 p-6">
          <div><DialogTitle className="text-xl leading-tight font-bold">{product.name}</DialogTitle><p className="mt-1.5 text-muted-foreground"><strong className="text-foreground tabular-nums">{euro(product.price)}</strong>{product.size && ` · ${product.size}`}</p></div>
          <Stepper item={product} quantity={quantityOf(product.id)} onQuantity={onQuantity} />
        </div>
      </DialogContent>}
    </Dialog>
    <Lightbox images={galleryImages} index={viewerIndex} onClose={() => setViewerIndex(null)} onIndex={setViewerIndex} />
  </>;
}
