import { BRAND_INFO } from "@/data/brand";

const { phoneDigits, addressLines } = BRAND_INFO.contact;

export interface EnquiryDetails {
  name: string;
  email: string;
  phone: string;
  product: string;
  message: string;
  /** Home, shop or bulk; only asked on the order slip. */
  purpose?: string;
}

export type EnquiryErrors = Partial<Record<keyof EnquiryDetails, string>>;

/** What a visitor who has not picked a pack is asking about. */
export const GENERAL_ENQUIRY = "General Pantry Enquiry";

/** With packs already chosen, a written message is a bonus and not required. */
export function checkEnquiry(form: EnquiryDetails, packsChosen = false): EnquiryErrors {
  const errors: EnquiryErrors = {};
  if (form.name.trim().length < 2) {
    errors.name = "Please enter your name.";
  }
  if (form.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
    errors.email = "Please check this email address, or leave it empty.";
  }
  if (!packsChosen && form.message.trim().length < 2) {
    errors.message = "Please tell us the quantity or what you would like to know.";
  }
  return errors;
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
export function enquiryMessage({
  name,
  email,
  phone,
  product,
  message,
  purpose = "",
}: EnquiryDetails) {
  const lines = [
    ["Name", name],
    ["Phone", phone],
    ["Email", email],
    ["Product", product],
    ["For", purpose],
    ["Message", message],
  ]
    .filter(([, value]) => value.trim())
    .map(([label, value]) => `${label}: ${value.trim()}`);
  return ["Hello Aaro Foods, I have an enquiry.", "", ...lines].join("\n");
}
