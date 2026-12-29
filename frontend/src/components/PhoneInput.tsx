import { useMemo } from 'react';
import { getCountries, getCountryCallingCode, parsePhoneNumberFromString, type CountryCode } from 'libphonenumber-js/max';
import { ChevronDown } from 'lucide-react';
import { InputGroup, InputGroupAddon, InputGroupInput } from '@/components/ui/input-group';
import { useSiteSettings } from '../contexts/SiteSettingsContext';

const POPULAR: CountryCode[] = ['AL', 'XK', 'MK', 'ME', 'IT', 'DE', 'GR', 'GB', 'CH', 'AT', 'FR', 'US'];
const flag = (code: string) => String.fromCodePoint(...[...code].map((char) => 0x1f1e6 + char.charCodeAt(0) - 65));

/** Parses what the guest typed for the chosen country; returns E.164 when valid. */
export function parsePhone(value: string, country: CountryCode) {
  const parsed = parsePhoneNumberFromString(value.trim(), value.trim().startsWith('+') ? undefined : country);
  return parsed && parsed.isValid() ? parsed : null;
}

export default function PhoneInput({ id, country, value, onCountry, onValue, invalid }: {
  id?: string;
  country: CountryCode;
  value: string;
  onCountry: (country: CountryCode) => void;
  onValue: (value: string) => void;
  invalid?: boolean;
}) {
  const { language, t } = useSiteSettings();
  const countries = useMemo(() => {
    const names = new Intl.DisplayNames([language], { type: 'region' });
    const label = (code: CountryCode) => `${flag(code)} ${names.of(code) || code} (+${getCountryCallingCode(code)})`;
    const rest = getCountries().filter((code) => !POPULAR.includes(code))
      .map((code) => ({ code, name: label(code) })).sort((a, b) => a.name.slice(3).localeCompare(b.name.slice(3), language));
    return [...POPULAR.map((code) => ({ code, name: label(code) })), { code: '' as CountryCode, name: '──────────' }, ...rest];
  }, [language]);

  function change(next: string) {
    onValue(next);
    // Typing a full international number (+39…) switches the country automatically.
    if (next.trim().startsWith('+')) {
      const parsed = parsePhoneNumberFromString(next.trim());
      if (parsed?.country && parsed.country !== country) onCountry(parsed.country);
    }
  }

  // The country list is a native select laid over the flag: ~240 entries scroll and search best with the phone's own picker.
  return <InputGroup className="h-11">
    <InputGroupAddon className="relative h-full gap-1 rounded-l-md pr-1 text-foreground has-[select:focus-visible]:ring-[3px] has-[select:focus-visible]:ring-ring/50">
      <span aria-hidden="true" className="text-lg">{flag(country)}</span><ChevronDown aria-hidden="true" className="opacity-60" />
      <select aria-label={t('country')} title={t('country')} value={country} className="absolute inset-0 w-full cursor-pointer bg-popover text-base text-popover-foreground opacity-0"
        onChange={(event) => event.target.value && onCountry(event.target.value as CountryCode)}>
        {countries.map(({ code, name }) => <option key={code || 'divider'} value={code} disabled={!code}>{name}</option>)}
      </select>
    </InputGroupAddon>
    <span className="pl-1 text-sm text-muted-foreground tabular-nums">+{getCountryCallingCode(country)}</span>
    <InputGroupInput id={id} className="h-full" type="tel" inputMode="tel" autoComplete="tel-national" value={value} maxLength={30} required
      aria-invalid={invalid || undefined} onChange={(event) => change(event.target.value)} />
  </InputGroup>;
}
