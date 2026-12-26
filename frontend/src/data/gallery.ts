export type GalleryCategory = 'outside' | 'living' | 'bedrooms' | 'bathroom';
export type GalleryPhoto = { id: string; category: GalleryCategory; src: string; thumb: string };

const photo = (id: string, category: GalleryCategory): GalleryPhoto =>
  ({ id, category, src: `/Picture/vila/${id}.jpg`, thumb: `/Picture/vila/thumbs/${id}.jpg` });

export const heroPhoto = '/Picture/vila/hero.jpg';

export const gallery: GalleryPhoto[] = [
  photo('living-sofa', 'living'), photo('kitchen', 'living'), photo('dining', 'living'), photo('living-tv', 'living'), photo('hallway', 'living'),
  photo('bedroom1', 'bedrooms'), photo('bedroom1-window', 'bedrooms'), photo('bedroom1-dresser', 'bedrooms'),
  photo('bedroom2', 'bedrooms'), photo('bedroom2-bed', 'bedrooms'), photo('towels', 'bedrooms'),
  photo('bathroom', 'bathroom'), photo('bathroom-sink', 'bathroom'), photo('shower', 'bathroom'),
  photo('patio-table', 'outside'), photo('gate-house', 'outside'), photo('patio-side', 'outside'),
  photo('courtyard-parking', 'outside'), photo('entrance', 'outside')
];

/** The five photos shown large in the apartment mosaic. */
export const featured = ['living-sofa', 'bedroom1', 'kitchen', 'bathroom', 'patio-table']
  .map((id) => gallery.find((item) => item.id === id)!);

export const galleryCategories = [
  ['outside', 'galleryOutside'], ['living', 'galleryLiving'], ['bedrooms', 'galleryBedrooms'], ['bathroom', 'galleryBathroom']
] as const;
