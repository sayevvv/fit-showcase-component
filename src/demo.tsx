'use client';

import { FashionLookbook, type LookbookArticle } from '@/components/ui/fashion-lookbook';

const ASSET_BASE = 'https://cdn.jsdelivr.net/gh/sayevvv/fit-showcase-component@main/public/assets';

export const DEMO_ARTICLES: LookbookArticle[] = [
  {
    id: 'look-01',
    code: 'article 001',
    title: 'Frog-Button Track Set',
    price: '$240',
    alt: 'Look 1: Cream frog-button track jacket and wide black trousers',
    description:
      'Relaxed cream zip track jacket finished with tonal sleeve striping and five traditional frog-button closures, anchored by oversized black twill trousers and hardware.',
    pieces: [
      'Cream frog-button zip track jacket',
      'Wide-leg 3-button black trouser',
      'Studded western belt & silver wallet chain',
      'Tan lug-sole suede boot',
    ],
    material: 'Brushed cotton fleece & heavyweight cotton twill',
    fit: 'Boxy cropped jacket over relaxed wide-leg cut',
    sizes: ['S', 'M', 'L', 'XL'],
    image: `${ASSET_BASE}/look-01.png`,
    video: `${ASSET_BASE}/look-01.mp4`,
    cropPosition: 'center 10%',
    startTime: 2,
  },
  {
    id: 'look-02',
    code: 'article 002',
    title: 'Fitted Shirt & Wide Wash',
    price: '$195',
    alt: 'Look 2: Fitted white short-sleeve shirt and wide washed jeans',
    description:
      'Sculpted white short-sleeve utility button-up paired with low-slung wide-leg faded denim, balanced with sleek burgundy patent accents.',
    pieces: [
      'Fitted white short-sleeve collared shirt',
      'Wide-leg faded indigo baggy denim',
      'Burgundy patent shoulder bag',
      'Pointed burgundy kitten heels',
    ],
    material: 'Stretch cotton poplin & 13oz enzyme-washed denim',
    fit: 'Tailored waist shirting with full-length puddled drape',
    sizes: ['S', 'M', 'L', 'XL'],
    image: `${ASSET_BASE}/look-02.png`,
    video: `${ASSET_BASE}/look-02.mp4`,
    cropPosition: 'center 10%',
    startTime: 2,
  },
  {
    id: 'look-03',
    code: 'article 003',
    title: 'Rib Cami & Distressed Wide',
    price: '$185',
    alt: 'Look 3: Black camisole and distressed wide-leg jeans',
    description:
      'Minimal matte black spaghetti-strap camisole layered with heavy silver link hardware against sand-washed vintage-tint wide denim and chunky skate soles.',
    pieces: [
      'Black spaghetti-strap camisole',
      'Chunky silver padlock link chain',
      'Distressed vintage-wash wide-leg denim',
      'Black-and-white skate sneakers',
    ],
    material: 'Fine-rib modal jersey & heavyweight vintage-washed denim',
    fit: 'Close-fit top contrasted with baggy straight-wide leg',
    sizes: ['S', 'M', 'L', 'XL'],
    image: `${ASSET_BASE}/look-03.png`,
    video: `${ASSET_BASE}/look-03.mp4`,
    cropPosition: 'center 10%',
    startTime: 2,
  },
  {
    id: 'look-04',
    code: 'article 004',
    title: 'Heavy Whiskered Jorts Set',
    price: '$220',
    alt: 'Look 4: Striped beanie, white tee, wide denim jorts, and wheat boots',
    description:
      'Clean slim white crew tee tucked into below-knee whiskered blue denim jorts, grounded by heavyweight wheat nubuck boots and knit headwear.',
    pieces: [
      'Black-and-white striped knit beanie',
      'Fitted white heavyweight crew tee',
      'Wide whiskered blue denim jorts',
      'Wheat lace-up nubuck work boots',
    ],
    material: 'Combed cotton jersey & 14oz whiskered indigo denim',
    fit: 'Fitted upper silhouette with oversized below-knee shorts',
    sizes: ['S', 'M', 'L', 'XL'],
    image: `${ASSET_BASE}/look-04.png`,
    video: `${ASSET_BASE}/look-04.mp4`,
    cropPosition: 'center 10%',
    startTime: 2,
  },
];

export function LookbookDemo() {
  return <FashionLookbook articles={DEMO_ARTICLES} />;
}

export default LookbookDemo;
