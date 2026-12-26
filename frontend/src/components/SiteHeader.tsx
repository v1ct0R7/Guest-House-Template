import { Button } from '@fluentui/react-components';
import { Link } from 'react-router-dom';
import BrandLogo from './BrandLogo';
import { useSiteSettings, type Language } from '../contexts/SiteSettingsContext';
import { site } from '../config/site';

export default function SiteHeader({ onLogin, onSignOut, user, cartCount, onCart }: {
  onLogin: () => void;
  onSignOut: () => void;
  user: { name: string } | null;
  cartCount: number;
  onCart: () => void;
}) {
  const { language, setLanguage, theme, toggleTheme, t } = useSiteSettings();
  return <header className="site-header">
    <div className="site-header-inner">
      <Link className="brand" to="/" aria-label={site.name}>
        <BrandLogo />
      </Link>
      <div className="header-right">
        <nav className="main-nav" aria-label="Main navigation">
          <a href="/#stays">{t('apartment')}</a><a href="/#shop">{t('shop')}</a><a href="/#discover">{t('explore')}</a><a href="/#contact">{t('contact')}</a>
        </nav>
        <div className="header-actions">
          <label className="language-control"><span className="visually-hidden">{t('languageLabel')}</span>
            <select value={language} onChange={(event) => setLanguage(event.target.value as Language)} aria-label={t('languageLabel')}>
              <option value="sq">SQ</option><option value="en">EN</option><option value="it">IT</option><option value="de">DE</option><option value="es">ES</option>
            </select>
          </label>
          <Button appearance="subtle" className="theme-toggle" onClick={toggleTheme} aria-label={theme === 'light' ? t('themeDark') : t('themeLight')} aria-pressed={theme === 'dark'}>
            {theme === 'light' ? '☾' : '☀'}
          </Button>
          {cartCount > 0 && <Button appearance="subtle" onClick={onCart} aria-label={`${t('orderTitle')} (${cartCount})`}>🛒 {cartCount}</Button>}
          {user
            ? <Button appearance="subtle" onClick={onSignOut}><span className="header-user">{user.name}&nbsp;·&nbsp;</span>{t('signOut')}</Button>
            : <Button appearance="subtle" onClick={onLogin}>{t('signIn')}</Button>}
          <Link to="/booking" className="button-link"><Button appearance="primary" className="top-book">{t('bookStay')} <span>↗</span></Button></Link>
        </div>
      </div>
    </div>
  </header>;
}
