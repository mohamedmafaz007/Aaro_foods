# Aaro_foods

The Aaro Foods website: a one-page Next.js 15 site with 24 products, scroll animations and enquiries over WhatsApp.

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
| Products | `data/products.ts` |
| Categories | `data/categories.ts` |
| Menu, privacy and terms text | `data/navigation.ts` |
| Pictures | `public/images` |

When you replace a picture, give it a new file name and update the name in the code. Resized pictures are kept for 31 days, so the same name would go on showing the old one.
