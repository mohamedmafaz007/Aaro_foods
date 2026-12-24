import { BRAND_INFO } from "@/data/brand";

const { phoneDigits, addressLines } = BRAND_INFO.contact;

export interface EnquiryDetails {
  name: string;
  email: string;
  phone: string;
  product: string;
  message: string;
}

export const TEL_HREF = `tel:+${phoneDigits}`;

export const DIRECTIONS_HREF = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
  addressLines.join(" ")
)}`;

/** Opens a WhatsApp chat with Aaro Foods, with the text already typed in. */
export function whatsappHref(text = "Hello Aaro Foods, I would like to know more about your products.") {
  return `https://wa.me/${phoneDigits}?text=${encodeURIComponent(text)}`;
}

/** The message a visitor sends, with empty optional fields left out. */
export function enquiryMessage({ name, email, phone, product, message }: EnquiryDetails) {
  const lines = [
    ["Name", name],
    ["Phone", phone],
    ["Email", email],
    ["Product", product],
    ["Message", message],
  ]
    .filter(([, value]) => value.trim())
    .map(([label, value]) => `${label}: ${value.trim()}`);
  return ["Hello Aaro Foods, I have an enquiry.", "", ...lines].join("\n");
}
