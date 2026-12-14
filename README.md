# fit-showcase-component

Minimalist editorial fashion lookbook showcase with isolated hover blur, cursor-following `1:1` outfit-check video preview, and a smooth FLIP transition into a `30% / 70%` article detail modal.

![Fit Showcase Hover Preview](./docs/preview-hover.png)

## Features

- **Clean Pure-White / Dark Editorial Grid:** `1 × 4` desktop row (`2 × 2` mobile/tablet) with transparent-background standing cutouts aligned on a shared baseline and single-line article + price captions (`dark:` variants included).
- **Isolated Hover Blur & Bare CTA:** Hovering a figure blurs only that character (`blur-[5px]`) and reveals a stationary container-free pointer icon + `see more` label centered over it.
- **Cursor-Following `1:1` Video Preview:** Pre-mounted muted `<video>` elements glide beside the pointer via `requestAnimationFrame` lerp tracking with automatic viewport edge flipping and seamless `[startTime .. duration]` looping (skipping intro frames).
- **FLIP Click-to-Detail Modal:** Clicking an article smoothly docks the playing hover video into the left `30%` slot of a contextual detail modal (anchored right of left-half items, left of right-half items) while displaying garment breakdown, material, fit notes, and accessible size selection on the right `70%`.
- **Zero Heavy Animation Dependencies:** Built strictly with React 19, TypeScript, Tailwind CSS v4, `clsx`, and `tailwind-merge`, with full `prefers-reduced-motion` and keyboard (`Escape` / focus restoration) support.

## States & Interaction

| Resting Grid | Click-to-Detail Modal (`30% / 70%`) |
| :---: | :---: |
| ![Resting Grid](./docs/preview-grid.png) | ![Detail Modal](./docs/preview-detail.png) |

## Installation

```bash
npm install react react-dom clsx tailwind-merge
```

Copy [`src/components/ui/fashion-lookbook.tsx`](./src/components/ui/fashion-lookbook.tsx) and [`src/lib/utils.ts`](./src/lib/utils.ts) into your React + Tailwind project.

## Quick Start

```tsx
'use client';

import { FashionLookbook, type LookbookArticle } from '@/components/ui/fashion-lookbook';

const articles: LookbookArticle[] = [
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
    image: '/assets/look-01.png',
    video: '/assets/look-01.mp4',
    cropPosition: 'center 10%',
    startTime: 2,
  },
];

export default function Page() {
  return (
    <FashionLookbook
      articles={articles}
      onArticleOpen={(article) => console.log('Opened:', article.code)}
      onSizeSelect={(article, size) => console.log(article.code, size)}
    />
  );
}
```

## API Reference

### `FashionLookbookProps`

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `articles` | `LookbookArticle[]` | required | Items rendered on the lookbook grid |
| `defaultStartTime` | `number` | `2` | Fallback start offset (seconds) when an article omits `startTime` |
| `onArticleOpen` | `(article: LookbookArticle) => void` | — | Callback fired when an article detail modal opens |
| `onSizeSelect` | `(article: LookbookArticle, size: string) => void` | — | Callback fired when a user selects a size inside the modal |
| `className` | `string` | — | Optional Tailwind class overrides for the outer `<main>` container |

### `LookbookArticle`

| Field | Type | Required | Description |
| --- | --- | --- | --- |
| `id` | `string` | Yes | Unique item identifier |
| `code` | `string` | Yes | Single-line label below the figure (e.g. `"article 001"`) |
| `title` | `string` | Yes | Editorial title displayed inside the detail modal |
| `price` | `string` | Yes | Formatted price string |
| `alt` | `string` | Yes | Accessible description for the figure button and image |
| `image` | `string` | Yes | Transparent-background `2:3` full-body PNG/WebP URL |
| `video` | `string` | Yes | Portrait (`9:16`) or square outfit-check MP4 URL |
| `description` | `string` | Yes | Editorial summary shown in the modal |
| `pieces` | `string[]` | Yes | Garment and accessory breakdown list |
| `material` | `string` | Yes | Textile & material summary |
| `fit` | `string` | Yes | Silhouette and sizing note |
| `sizes` | `string[]` | No | Size options (`['S', 'M', 'L', 'XL']` by default) |
| `cropPosition` | `string` | No | CSS `object-position` for the `1:1` hover crop (`"center 10%"`) |
| `startTime` | `number` | No | Loop start offset in seconds (`2` by default) |

## Media Guidelines

- **Images (`image`):** Use transparent-background PNG/WebP cutouts on uniform `2:3` canvases so isolated `blur()` transitions stay completely spotless on `#ffffff` and `#0a0a0a`.
- **Videos (`video`):** Muted `9:16` portrait MP4 clips (`preload="auto"`, `playsInline`) work best—hover crops to a `1:1` square (`cropPosition`), and clicking expands to full-body `center center` inside the modal's left `30%` slot.

## Project Structure

```text
src/
├── components/ui/
│   ├── fashion-lookbook.tsx   # Main 'use client' component & TypeScript interfaces
│   └── index.ts               # Barrel export
├── data/
│   └── demo-articles.ts       # Sample 4-fit lookbook dataset
├── lib/
│   └── utils.ts               # clsx + tailwind-merge cn() helper
├── demo.tsx                   # Self-contained 21st.dev demo entry
├── App.tsx
├── main.tsx
└── index.css
docs/
├── preview-hover.png
├── preview-grid.png
└── preview-detail.png
public/assets/
├── look-01.png .. look-04.png
└── look-01.mp4 .. look-04.mp4
```

## Local Development

```bash
npm install
npm run dev
npm run typecheck
npm run build
```

## License

MIT
