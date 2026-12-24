# Aaro_foods

The Aaro Foods website, made with Next.js 15: a home page, a page for each of the 24 products, scroll animations and enquiries over WhatsApp.

## Run it on your computer

You need Node.js 20 or newer.

```bash
npm install
npm run dev
```

Then open http://localhost:3000.

To see the finished, faster version:

```bash
npm run build
npm start
```

## Put it online with Vercel

1. Open https://vercel.com/new and import this repository.
2. Leave every setting as it is. Vercel recognises Next.js, and no environment variables are needed.
3. Press **Deploy**.

Each push to `main` then updates the live site.

## Where to change things

| What | File |
| --- | --- |
| Phone, WhatsApp number, address, opening hours | `data/brand.ts` |
| Products (each one gets its own page at `/products/<slug>`) | `data/products.ts` |
| Colour and shape of the grain that falls for each product | `lib/looks.ts` |
| Categories | `data/categories.ts` |
| Menu, privacy and terms text | `data/navigation.ts` |
| Pictures | `public/images` |
| The ear of wheat that scrolls the page | `components/navigation/WheatScrollbar.tsx` |
| The packs that jump off the shelf into their cards | `hooks/usePackDrop.ts`, `lib/packDrop.ts` |
| How much flour or grain falls, sun, wind and light in the live scenes | `components/hero`, `components/contact` |

When you replace a picture, give it a new file name and update the name in the code. Resized pictures are kept for 31 days, so the same name would go on showing the old one.

## Where the scene pictures come from

The wheat field, the table, the oak shelf and the shop counter in `public/images/scenes` were made for this site in Blender. They use wood and sky photographs from [Poly Haven](https://polyhaven.com), which are free for any use (CC0). `lib/table.ts` holds the camera of the hero picture, so packs added on the page stand exactly on the board.

## Where the pack pictures come from

`public/images/packs` and `public/images/family` are restored from the two WhatsApp photos of the packs. The 19 small packs were only 210 dots wide there, so their names were set again in Newsreader (an open font), and the logo, badges and bowl were taken from the five larger packs. If you have the printer's own artwork, export each pack about 1200 dots wide on a transparent background and use that instead.
