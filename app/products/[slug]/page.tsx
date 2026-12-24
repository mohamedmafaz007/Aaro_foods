import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ProductPage } from "@/components/products/ProductPage";
import { getProductBySlug, PRODUCTS, productHref } from "@/data/products";

interface PageProps {
  params: Promise<{ slug: string }>;
}

/** All 24 pages are built ahead of time; any other address is a "not found". */
export const dynamicParams = false;
export const generateStaticParams = () => PRODUCTS.map(({ slug }) => ({ slug }));

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const product = getProductBySlug((await params).slug);
  if (!product) return {};
  const title = `${product.name} (1 kg) | Aaro Foods`;
  const description = `${product.shortDescription} ${product.culinaryUses[0]}. Ask Aaro Foods, Madurai, for details.`;
  // The picture people see when the page is shared on WhatsApp.
  const image = `/_next/image?url=${encodeURIComponent(product.image)}&w=640&q=75`;
  return {
    title,
    description,
    alternates: { canonical: productHref(product) },
    openGraph: { title, description, url: productHref(product), images: [image], type: "website" },
  };
}

export default async function Page({ params }: PageProps) {
  const product = getProductBySlug((await params).slug);
  if (!product) notFound();
  return <ProductPage key={product.id} slug={product.slug} />;
}
