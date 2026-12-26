import { useMemo } from 'react';
import { getCountries, getCountryCallingCode, parsePhoneNumberFromString, type CountryCode } from 'libphonenumber-js/max';
import { useSiteSettings } from '../contexts/SiteSettingsContext';

const POPULAR: CountryCode[] = ['AL', 'XK', 'MK', 'ME', 'IT', 'DE', 'GR', 'GB', 'CH', 'AT', 'FR', 'US'];
const flag = (code: string) => String.fromCodePoint(...[...code].map((char) => 0x1f1e6 + char.charCodeAt(0) - 65));

/** Parses what the guest typed for the chosen country; returns E.164 when valid. */
export function parsePhone(value: string, country: CountryCode) {
  const parsed = parsePhoneNumberFromString(value.trim(), value.trim().startsWith('+') ? undefined : country);
  return parsed && parsed.isValid() ? parsed : null;
}

export default function PhoneInput({ country, value, onCountry, onValue, invalid }: {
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

  return <span className={invalid ? 'phone-input invalid' : 'phone-input'}>
    <span className="phone-country" title={t('country')}>
      <span aria-hidden="true">{flag(country)}<i>▾</i></span>
      <select aria-label={t('country')} value={country} onChange={(event) => event.target.value && onCountry(event.target.value as CountryCode)}>
        {countries.map(({ code, name }) => <option key={code || 'divider'} value={code} disabled={!code}>{name}</option>)}
      </select>
    </span>
    <span className="phone-prefix">+{getCountryCallingCode(country)}</span>
    <input type="tel" inputMode="tel" autoComplete="tel-national" value={value} maxLength={30}
      placeholder={country === 'AL' ? '68 123 4567' : ''} aria-invalid={invalid || undefined} aria-label={t('phone')}
      onChange={(event) => change(event.target.value)} />
  </span>;
}
