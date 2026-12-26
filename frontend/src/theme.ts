import { createDarkTheme, createLightTheme, type BrandVariants, type Theme } from '@fluentui/react-components';

/** Brand teal (#087f8c at 80) so every Fluent primary button matches the site. */
export const vilaBrand: BrandVariants = { 10: '#021a1d', 20: '#03282d', 30: '#04373d', 40: '#05454d', 50: '#05545c', 60: '#06626c', 70: '#07717c', 80: '#087f8c', 90: '#258e9a', 100: '#429ea8', 110: '#5eadb5', 120: '#7bbcc3', 130: '#98cbd1', 140: '#b4dade', 150: '#d1eaec', 160: '#eef9fa' };

export const vilaLightTheme: Theme = createLightTheme(vilaBrand);
export const vilaDarkTheme: Theme = { ...createDarkTheme(vilaBrand), colorBrandForeground1: vilaBrand[110], colorBrandForegroundLink: vilaBrand[120] };
