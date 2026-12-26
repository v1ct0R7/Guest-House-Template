import { useEffect, useMemo, useState } from 'react';
import { Button, Spinner } from '@fluentui/react-components';
import { Link } from 'react-router-dom';
import { getRooms, getShopItems } from '../api';
import type { GuestRate, ShopItem } from '../api/types';
import { useSiteSettings } from '../contexts/SiteSettingsContext';
import BrandLogo from '../components/BrandLogo';
import Lightbox, { Popup, type LightboxImage } from '../components/Lightbox';
import { featured, gallery, galleryCategories, heroPhoto, type GalleryCategory } from '../data/gallery';
import { mapUrl, site, whatsappUrl } from '../config/site';

const shopCategories = [
  ['all', 'everything'], ['drinks', 'drinks'], ['beer-wine', 'beerWine'],
  ['snacks', 'snacks'], ['ice-cream', 'iceCream'], ['local', 'localFinds']
] as const;

const places = [
  { title: 'neighborhood', description: 'neighborhoodDescription', group: 'tirana' },
  { title: 'bunkArt', description: 'bunkArtDescription', group: 'tirana' },
  { title: 'dajti', description: 'dajtiDescription', group: 'tirana' },
  { title: 'berat', description: 'beratDescription', group: 'albania' },
  { title: 'riviera', description: 'rivieraDescription', group: 'albania' }
] as const;

const amenities = [
  ['▣', 'bedrooms'], ['⌂', 'livingKitchen'], ['◌', 'bathroomShower'], ['⛬', 'courtyardParking'],
  ['❄', 'airCon'], ['◎', 'washer'], ['▭', 'tv'], ['✦', 'babyCot'], ['☀', 'patio']
] as const;

const euro = (value: number) => `€${value.toFixed(value % 1 ? 2 : 0)}`;

export type CartLine = { item: ShopItem; quantity: number };

const productIcon = (item: ShopItem) => item.category === 'local' ? '✿' : item.category === 'ice-cream' ? '❄' : item.category === 'snacks' ? '◇' : item.category === 'beer-wine' ? '▧' : '◉';

function Stepper({ item, quantity, onQuantity }: { item: ShopItem; quantity: number; onQuantity: (item: ShopItem, quantity: number) => void }) {
  const { t } = useSiteSettings();
  return <span className="stepper">
    <button onClick={() => onQuantity(item, quantity - 1)} disabled={!quantity} aria-label={`${t('removeOne')} ${item.name}`}>−</button>
    <output aria-live="polite">{quantity}</output>
    <button onClick={() => onQuantity(item, quantity + 1)} disabled={quantity >= 20} aria-label={`${t('addOne')} ${item.name}`}>+</button>
  </span>;
}

export default function Home({ cart, onQuantity, onViewCart }: {
  cart: CartLine[];
  onQuantity: (item: ShopItem, quantity: number) => void;
  onViewCart: () => void;
}) {
  const [rates, setRates] = useState<GuestRate[]>([]);
  const [shop, setShop] = useState<ShopItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [shopCategory, setShopCategory] = useState('all');
  const [photoCategory, setPhotoCategory] = useState<GalleryCategory | 'all'>('all');
  const [viewer, setViewer] = useState<{ images: LightboxImage[]; index: number } | null>(null);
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
  const openPhoto = (id: string) => setViewer({ images: galleryImages, index: gallery.findIndex((photo) => photo.id === id) });

  const visibleShop = shopCategory === 'all' ? shop : shop.filter((item) => item.category === shopCategory);
  const quantityOf = (id: string) => cart.find((line) => line.item.id === id)?.quantity || 0;
  const cartCount = cart.reduce((sum, line) => sum + line.quantity, 0);
  const cartTotal = cart.reduce((sum, line) => sum + line.item.price * line.quantity, 0);
  const minRate = rates.length ? Math.min(...rates.map((rate) => rate.price)) : 40;

  return <>
    <main>
      <section className="hero-wrap">
        <div className="hero-copy">
          <p className="eyebrow"><span className="eyebrow-dot" /> {t('homeWelcome')}</p>
          <h1>{t('heroTitle')}</h1>
          <p className="hero-description">{t('heroDescription')}</p>
          <div className="hero-actions"><Link to="/booking" className="button-link"><Button appearance="primary" size="large">{t('findStay')} <span>↗</span></Button></Link><a className="text-link" href="#stays">{t('exploreRooms')} <span>↓</span></a></div>
          <div className="hero-meta"><span>{t('goodStays')}</span><i /> <span className="meta-pin">⌖</span><span>{site.city}, {site.country}</span></div>
        </div>
        <div className="hero-photo">
          <img src={heroPhoto} alt={site.name} />
          <div className="photo-note"><span className="note-icon">⌂</span><span><strong>{t('heroNoteTitle')}</strong><small>{t('upToSix')} · {t('fromPrice')} {euro(minRate)} {t('night')}</small></span></div>
          <span className="decor-spark">✳</span>
        </div>
      </section>

      <section className="section apartment-section" id="stays">
        <div className="section-heading">
          <div><p className="eyebrow">{t('apartment').toUpperCase()}</p><h2>{t('apartmentTitle')}</h2><p className="section-subtitle">{t('apartmentSubtitle')}</p></div>
        </div>
        <div className="apartment-grid">
          <div className="mosaic">
            {featured.map((photo, index) => <button key={photo.id} className={`mosaic-tile tile-${index}`} onClick={() => openPhoto(photo.id)} aria-label={`${t('viewPhoto')}: ${categoryLabel(photo.category)}`}>
              <img src={index === 0 ? photo.src : photo.thumb} alt="" loading={index === 0 ? 'eager' : 'lazy'} />
              {index === featured.length - 1 && <span className="mosaic-more">＋{gallery.length - featured.length} {t('photos')} · {t('viewAllPhotos')}</span>}
            </button>)}
          </div>
          <aside className="apartment-card">
            <p className="eyebrow">{t('priceTitle').toUpperCase()}</p>
            {loading ? <div className="loading-line"><Spinner size="tiny" /></div> : error
              ? <div className="error-box" role="alert">{error}</div>
              : <ul className="rate-list">{rates.map((rate) => <li key={rate.guests}>
                <span>{rate.guests} {rate.guests === 1 ? t('person') : t('guests')}</span><i /><strong>{euro(rate.price)}</strong>
              </li>)}</ul>}
            <p className="rate-note">{t('priceNote')}</p>
            <Link to="/booking" className="button-link"><Button appearance="primary" className="card-book">{t('bookStay')} <span>↗</span></Button></Link>
          </aside>
        </div>
        <ul className="amenities">{amenities.map(([icon, key]) => <li key={key}><span aria-hidden="true">{icon}</span>{t(key)}</li>)}</ul>
        <div className="gallery-block">
          <div className="chip-row" role="group" aria-label={t('photos')}>
            <button className={photoCategory === 'all' ? 'chip active' : 'chip'} onClick={() => setPhotoCategory('all')}>{t('everything')} <small>{gallery.length}</small></button>
            {galleryCategories.map(([id, key]) => <button key={id} className={photoCategory === id ? 'chip active' : 'chip'} onClick={() => setPhotoCategory(id)}>
              {t(key)} <small>{gallery.filter((photo) => photo.category === id).length}</small>
            </button>)}
          </div>
          <div className="thumb-grid">{visiblePhotos.map((photo) => <button key={photo.id} className="thumb" onClick={() => openPhoto(photo.id)} aria-label={`${t('viewPhoto')}: ${categoryLabel(photo.category)}`}>
            <img src={photo.thumb} alt="" loading="lazy" />
          </button>)}</div>
        </div>
      </section>

      <section className="shop-section" id="shop">
        <div className="shop-copy">
          <p className="eyebrow">{t('littleThings')}</p>
          <h2>{t('shopTitle')}</h2>
          <p>{t('shopDescription')}</p>
          <p className="shop-footnote">{t('cashOnly')}</p>
        </div>
        <div className="shop-list">
          <div className="chip-row" aria-label="Filter shop items">{shopCategories.map(([id, key]) =>
            <button key={id} className={shopCategory === id ? 'chip active' : 'chip'} onClick={() => setShopCategory(id)}>{t(key)}</button>)}</div>
          <div className="shop-items-scroll">{visibleShop.map((item, index) => {
            const quantity = quantityOf(item.id);
            return <div className={quantity ? 'shop-item selected' : 'shop-item'} key={item.id}>
              <button className="shop-open" onClick={() => setProduct(item)} aria-label={`${t('viewPhoto')}: ${item.name}`}>
                {item.image
                  ? <span className="shop-thumb"><img src={item.image} alt="" loading="lazy" onError={(event) => { event.currentTarget.style.visibility = 'hidden'; }} /></span>
                  : <span className={`shop-emoji shop-emoji-${index % 3}`} aria-hidden="true">{productIcon(item)}</span>}
                <span className="shop-item-name"><strong>{item.name}</strong><small>{item.size ? `${item.size} · ` : ''}<b>{euro(item.price)}</b></small></span>
              </button>
              <Stepper item={item} quantity={quantity} onQuantity={onQuantity} />
            </div>;
          })}</div>
          <div className="shop-checkout">
            <Button appearance="primary" onClick={onViewCart} disabled={!cartCount}>{t('orderTitle')}{cartCount ? ` · ${cartCount}` : ''} <span>↗</span></Button>
            <span className="shop-total">{cartCount ? <>{t('cartTotal')} <strong>{euro(cartTotal)}</strong></> : t('pickWithPlus')}</span>
          </div>
        </div>
      </section>

      <section className="section discovery-section" id="discover">
        <div className="section-heading">
          <div><p className="eyebrow">{t('explore').toUpperCase()}</p><h2>{t('discoverTitle')}</h2><p className="section-subtitle">{t('discoverSubtitle')}</p></div>
          {tourismUrl
            ? <a className="text-link" href={tourismUrl} target="_blank" rel="noreferrer">{t('tourismLink')} ↗</a>
            : <span className="text-link disabled-link" aria-disabled="true">{t('comingSoon')}</span>}
        </div>
        <div className="place-grid">{places.map((place) => <article className="place-card" key={place.title}>
          <span className="place-category">{t(place.group)}</span><h3>{t(place.title)}</h3><p>{t(place.description)}</p>
          {tourismUrl ? <a href={tourismUrl} target="_blank" rel="noreferrer">{t('tourismLink')} ↗</a> : <span className="place-link-pending">{t('comingSoon')}</span>}
        </article>)}</div>
      </section>

      <section className="contact-section" id="contact"><div><p className="eyebrow">{t('contact').toUpperCase()}</p><h2>{t('contactTitle')}</h2><p className="contact-address">{site.address}</p></div><div className="contact-detail"><span>✆</span><div><small>Call or WhatsApp</small><a href={whatsappUrl}>{site.phoneDisplay}</a></div></div><div className="contact-detail"><span>✉</span><div><small>Drop us a note</small><a href={`mailto:${site.email}`}>{site.email}</a></div></div><a className="map-link" href={mapUrl} target="_blank" rel="noreferrer">{t('map')} ↗</a></section>
    </main>
    <footer className="site-footer"><Link to="/" className="brand"><BrandLogo size={34} /></Link><span>A warm welcome, every time.</span><span>© {new Date().getFullYear()} {site.name}</span></footer>
    {product && <Popup label={product.name} onClose={() => setProduct(null)} className="product-card">
      <div className="product-photo">{product.image
        ? <img src={product.image} alt={product.name} />
        : <span className="product-photo-empty"><span aria-hidden="true">{productIcon(product)}</span><small>{t('noPhotoYet')}</small></span>}</div>
      <div className="product-info">
        <div><h3>{product.name}</h3>{product.size && <p>{product.size}</p>}</div>
        <strong>{euro(product.price)}</strong>
        <Stepper item={product} quantity={quantityOf(product.id)} onQuantity={onQuantity} />
      </div>
    </Popup>}
    <Lightbox images={viewer?.images || []} index={viewer?.index ?? null} onClose={() => setViewer(null)} onIndex={(index) => setViewer((current) => current && { ...current, index })} />
  </>;
}
