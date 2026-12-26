import { site } from '../config/site';
export default function BrandLogo({ size = 40, tagline = 'STAY A LITTLE LONGER' }: { size?: number; tagline?: string }) {
  return <>
    <img className="brand-logo" src="/logo.svg" alt="" width={size} height={size} />
    <span className="brand-name">{site.name}<small>{tagline}</small></span>
  </>;
}
