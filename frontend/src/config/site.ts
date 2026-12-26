/** Property details shown on the public site. Replace every value with your own. */
export const site = {
  name: 'Guest House',
  city: 'Your City',
  country: 'Your Country',
  address: 'Street name 1, Your City, Your Country',
  phoneDisplay: '+000 00 000 0000',
  /** International format, digits only: used for the WhatsApp link. */
  whatsapp: '0000000000',
  email: 'info@example.com'
};

export const whatsappUrl = `https://wa.me/${site.whatsapp}`;
export const mapUrl = `https://maps.google.com/?q=${encodeURIComponent(site.address)}`;
