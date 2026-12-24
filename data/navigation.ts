import { BRAND_INFO } from "./brand";

export interface NavItem {
  label: string;
  href: string;
  sectionId: string;
}

export const NAV_ITEMS: NavItem[] = [
  { label: "Home", href: "#home", sectionId: "home" },
  { label: "About Us", href: "#about", sectionId: "about" },
  { label: "Our Products", href: "#products", sectionId: "products" },
  { label: "Categories", href: "#categories", sectionId: "categories" },
  { label: "Our Story", href: "#story-pin", sectionId: "story-pin" },
  { label: "Contact", href: "#contact", sectionId: "contact" },
];

export interface LegalContent {
  title: string;
  updatedNote: string;
  paragraphs: string[];
}

const { phoneDisplay, addressLines } = BRAND_INFO.contact;
const ADDRESS = addressLines.join(" ");

export const LEGAL_DOCUMENTS: Record<"privacy" | "terms", LegalContent> = {
  privacy: {
    title: "Privacy Policy",
    updatedNote: "How your enquiry details are used",
    paragraphs: [
      "Aaro Foods respects your privacy. The details you type into the Product Enquiry form (your name, phone number, email address, chosen product and message) are used only to write your enquiry message.",
      `When you submit the form, WhatsApp opens with that message addressed to Aaro Foods on ${phoneDisplay}. Nothing reaches us until you press send in WhatsApp, and this website does not keep a copy. Messages you send are also covered by WhatsApp's own privacy policy.`,
      `To ask about an enquiry you have sent, call or message ${phoneDisplay}, or write to Aaro Foods, ${ADDRESS}.`,
    ],
  },
  terms: {
    title: "Terms & Conditions",
    updatedNote: "Using this website",
    paragraphs: [
      "Welcome to the official Aaro Foods product showcase. All product names, packaging imagery, and 1 kg pack descriptions presented on this site highlight the Aaro Foods 24-product pantry collection.",
      "Availability, regional distribution, retail pricing, and wholesale quantities are shared directly by Aaro Foods when you enquire. Sending an enquiry does not place an order.",
      `All brand marks, Aaro Foods™ logos, the tagline 'Healthy Food Healthy Today', and packaging designs remain the intellectual property of Aaro Foods, ${ADDRESS}.`,
    ],
  },
};
