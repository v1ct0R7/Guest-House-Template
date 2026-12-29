import { useEffect, useState } from 'react';
import { CircleUserRound, Globe, LogOut, Menu, Moon, ShoppingBag, Sun } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuRadioGroup,
  DropdownMenuRadioItem, DropdownMenuSeparator, DropdownMenuTrigger
} from '@/components/ui/dropdown-menu';
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { cn } from '@/lib/utils';
import BrandLogo from './BrandLogo';
import { useSiteSettings, type Language } from '../contexts/SiteSettingsContext';
import { site } from '../config/site';
import { publicRoutes } from '../routes';

const sections = [
  { id: 'stays', label: 'apartment' }, { id: 'shop', label: 'shop' },
  { id: 'discover', label: 'explore' }, { id: 'contact', label: 'contact' }
] as const;

const languages: [Language, string][] = [['sq', 'Shqip'], ['en', 'English'], ['it', 'Italiano'], ['de', 'Deutsch'], ['es', 'Español']];

const onInk = 'text-ink-foreground hover:bg-ink-raised hover:text-ink-foreground dark:hover:bg-ink-raised data-[state=open]:bg-ink-raised focus-visible:ring-highlight/60';

/** The home-page section currently in the middle of the screen. */
function useActiveSection() {
  const { pathname } = useLocation();
  const [active, setActive] = useState('');
  useEffect(() => {
    setActive('');
    if (pathname !== publicRoutes.home) return;
    const observer = new IntersectionObserver((entries) => entries.forEach((entry) => {
      setActive((current) => entry.isIntersecting ? entry.target.id : current === entry.target.id ? '' : current);
    }), { rootMargin: '-45% 0px -54% 0px' });
    sections.forEach(({ id }) => { const element = document.getElementById(id); if (element) observer.observe(element); });
    return () => observer.disconnect();
  }, [pathname]);
  return active;
}

export default function SiteHeader({ onLogin, onSignOut, user, cartCount, onCart }: {
  onLogin: () => void;
  onSignOut: () => void;
  user: { name: string } | null;
  cartCount: number;
  onCart: () => void;
}) {
  const { language, setLanguage, theme, toggleTheme, t } = useSiteSettings();
  const [menuOpen, setMenuOpen] = useState(false);
  const active = useActiveSection();
  const themeLabel = theme === 'light' ? t('themeDark') : t('themeLight');
  const ThemeIcon = theme === 'light' ? Moon : Sun;

  return <header className="sticky top-0 z-40 border-b border-white/10 bg-ink text-ink-foreground">
    <div className="page flex h-18 items-center gap-2">
      <Link to="/" aria-label={site.name} className="mr-auto flex rounded-md outline-none focus-visible:ring-[3px] focus-visible:ring-highlight/60 xl:mr-0"><BrandLogo /></Link>

      <nav className="mx-auto hidden h-full items-stretch gap-1 xl:flex" aria-label={t('menu')}>
        {sections.map(({ id, label }) => <Link key={id} to={`/#${id}`} aria-current={active === id ? 'location' : undefined}
          className={cn('relative flex items-center rounded-md px-3 text-[0.94rem] font-medium whitespace-nowrap text-ink-muted transition-colors outline-none hover:text-ink-foreground focus-visible:ring-[3px] focus-visible:ring-highlight/60 focus-visible:ring-inset 2xl:px-4',
            'after:absolute after:inset-x-3 after:bottom-0 after:h-[3px] after:origin-left after:scale-x-0 after:rounded-t-full after:bg-highlight after:transition-transform',
            active === id && 'text-ink-foreground after:scale-x-100')}>{t(label)}</Link>)}
      </nav>

      <div className="flex items-center gap-1">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" className={cn('hidden px-2.5 uppercase xl:inline-flex', onInk)} aria-label={`${t('languageLabel')}: ${language.toUpperCase()}`}><Globe />{language}</Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuRadioGroup value={language} onValueChange={(value) => setLanguage(value as Language)}>
              {languages.map(([code, name]) => <DropdownMenuRadioItem key={code} value={code} lang={code}>{name}</DropdownMenuRadioItem>)}
            </DropdownMenuRadioGroup>
          </DropdownMenuContent>
        </DropdownMenu>
        <Button variant="ghost" size="icon" className={cn('hidden xl:inline-flex', onInk)} onClick={toggleTheme} aria-label={themeLabel}><ThemeIcon /></Button>
        {cartCount > 0 && <Button variant="ghost" size="icon" className={cn('relative', onInk)} onClick={onCart} aria-label={`${t('orderTitle')} (${cartCount})`}>
          <ShoppingBag className="size-5" />
          <span className="absolute -top-0.5 -right-0.5 grid h-4.5 min-w-4.5 place-items-center rounded-full bg-highlight px-1 text-[0.7rem] font-bold text-highlight-foreground tabular-nums">{cartCount}</span>
        </Button>}
        {user ? <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" className={cn('hidden max-w-40 px-2.5 xl:inline-flex', onInk)}><CircleUserRound className="size-5" /><span className="truncate">{user.name}</span></Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="min-w-52">
            <DropdownMenuLabel><span className="block text-xs font-normal text-muted-foreground">{t('account')}</span>{user.name}</DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem onSelect={onSignOut}><LogOut />{t('signOut')}</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu> : <Button variant="ghost" className={cn('hidden px-3 xl:inline-flex', onInk)} onClick={onLogin}><CircleUserRound className="size-5" />{t('signIn')}</Button>}
        <Button asChild variant="highlight" className="ml-1 hidden h-10 px-5 sm:inline-flex"><Link to={publicRoutes.booking}>{t('bookStay')}</Link></Button>

        <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
          <SheetTrigger asChild><Button variant="ghost" size="icon-lg" className={cn('xl:hidden', onInk)} aria-label={t('menu')}><Menu className="size-6" /></Button></SheetTrigger>
          <SheetContent closeLabel={t('close')} className="w-full gap-0 overflow-y-auto sm:max-w-sm" onCloseAutoFocus={(event) => event.preventDefault()}>
            <SheetHeader className="border-b bg-ink p-4.5 text-ink-foreground">
              <SheetTitle className="text-ink-foreground"><BrandLogo /></SheetTitle>
              <SheetDescription className="sr-only">{t('menu')}</SheetDescription>
            </SheetHeader>
            <nav className="grid px-4 py-3" aria-label={t('menu')}>
              {sections.map(({ id, label }) => <Link key={id} to={`/#${id}`} onClick={() => setMenuOpen(false)}
                className="border-b py-4 text-lg font-semibold outline-none last:border-0 focus-visible:text-primary">{t(label)}</Link>)}
            </nav>
            <div className="flex flex-wrap gap-2 px-4 pb-4" role="group" aria-label={t('languageLabel')}>
              {languages.map(([code, name]) => <Button key={code} size="sm" lang={code} variant={code === language ? 'default' : 'outline'} aria-pressed={code === language} onClick={() => setLanguage(code)}>{name}</Button>)}
            </div>
            <SheetFooter className="border-t">
              <Button variant="ghost" size="lg" className="justify-start" onClick={toggleTheme}><ThemeIcon />{themeLabel}</Button>
              {user
                ? <Button variant="outline" size="lg" onClick={() => { setMenuOpen(false); onSignOut(); }}><LogOut /><span className="truncate">{t('signOut')} ({user.name})</span></Button>
                : <Button variant="outline" size="lg" onClick={() => { setMenuOpen(false); onLogin(); }}><CircleUserRound />{t('signIn')}</Button>}
              <Button asChild variant="highlight" size="lg"><Link to={publicRoutes.booking} onClick={() => setMenuOpen(false)}>{t('bookStay')}</Link></Button>
            </SheetFooter>
          </SheetContent>
        </Sheet>
      </div>
    </div>
  </header>;
}
