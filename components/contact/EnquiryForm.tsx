"use client";

import { FormEvent, ReactNode, useEffect, useState } from "react";
import { AlertCircle, CheckCircle2 } from "lucide-react";
import { WhatsAppIcon } from "@/components/ui/WhatsAppIcon";
import { BRAND_INFO } from "@/data/brand";
import { PRODUCTS } from "@/data/products";
import {
  checkEnquiry,
  EnquiryDetails,
  EnquiryErrors,
  enquiryMessage,
  GENERAL_ENQUIRY,
  TEL_HREF,
  whatsappHref,
} from "@/lib/contact";

interface EnquiryFormProps {
  selectedProduct?: string;
  idPrefix?: string;
}

export function EnquiryForm({
  selectedProduct,
  idPrefix = "enquiry",
}: EnquiryFormProps) {
  const [values, setValues] = useState<EnquiryDetails>({
    name: "",
    email: "",
    phone: "",
    product: selectedProduct || GENERAL_ENQUIRY,
    message: "",
  });
  const [errors, setErrors] = useState<EnquiryErrors>({});
  const [sent, setSent] = useState<EnquiryDetails | null>(null);

  useEffect(() => {
    if (!selectedProduct) return;
    setValues((prev) => ({ ...prev, product: selectedProduct }));
    setSent(null);
  }, [selectedProduct]);

  const update = (field: keyof EnquiryDetails, value: string) => {
    setValues((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: undefined }));
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const found = checkEnquiry(values);
    setErrors(found);
    const firstInvalid = Object.keys(found)[0];
    if (firstInvalid) {
      document.getElementById(`${idPrefix}-${firstInvalid}`)?.focus();
      return;
    }
    window.open(whatsappHref(enquiryMessage(values)), "_blank", "noopener,noreferrer");
    setSent(values);
  };

  const labelClass = "block text-[13px] font-semibold text-[#123D28]/85";
  const inputClass =
    "mt-1.5 w-full rounded-xl border border-[#123D28]/20 bg-white px-4 py-3 text-[15px] text-[#1E2A20] transition-colors placeholder:text-[#4E5B50]/75 focus:border-[#397A3D] focus:outline-none";
  const quietButton =
    "inline-flex items-center rounded-full border border-[#123D28]/25 px-5 py-2.5 text-[13px] font-semibold text-[#123D28] transition-colors hover:bg-[#123D28]/10";

  if (sent) {
    return (
      <div role="status" className="text-[#123D28]">
        <CheckCircle2 className="h-9 w-9 text-[#397A3D]" />
        <h3 className="mt-4 font-serif text-3xl leading-tight font-semibold">
          One last tap: press send in WhatsApp.
        </h3>
        <p className="mt-3 max-w-md text-[15px] leading-relaxed text-[#1E2A20]/85">
          Your enquiry about {sent.product} is typed out and addressed to Aaro Foods. If
          WhatsApp did not open, use the button below or call{" "}
          <a href={TEL_HREF} className="font-semibold whitespace-nowrap underline underline-offset-4">
            {BRAND_INFO.contact.phoneDisplay}
          </a>
          .
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <a
            href={whatsappHref(enquiryMessage(sent))}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 rounded-full bg-[#D6A342] px-5 py-2.5 text-[13px] font-bold text-[#073B27] transition-colors hover:bg-[#e4b65a]"
          >
            <WhatsAppIcon className="h-4 w-4" />
            Open WhatsApp
          </a>
          <button type="button" onClick={() => setSent(null)} className={quietButton}>
            Edit enquiry
          </button>
        </div>
      </div>
    );
  }

  const field = (name: keyof EnquiryDetails, label: string, control: ReactNode) => (
    <div>
      <label htmlFor={`${idPrefix}-${name}`} className={labelClass}>
        {label}
      </label>
      {control}
      {errors[name] && (
        <p
          id={`${idPrefix}-${name}-error`}
          className="mt-1.5 flex items-center gap-1.5 text-[13px] text-[#A63A1C]"
        >
          <AlertCircle className="h-3.5 w-3.5 shrink-0" />
          {errors[name]}
        </p>
      )}
    </div>
  );

  const control = (name: keyof EnquiryDetails) => ({
    id: `${idPrefix}-${name}`,
    value: values[name],
    className: inputClass,
    "aria-invalid": Boolean(errors[name]),
    "aria-describedby": errors[name] ? `${idPrefix}-${name}-error` : undefined,
    onChange: (
      e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
    ) => update(name, e.target.value),
  });

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {field(
          "name",
          "Your name",
          <input {...control("name")} type="text" autoComplete="name" required />
        )}
        {field(
          "product",
          "Product",
          <select {...control("product")} className={`${inputClass} pr-10`}>
            <option value={GENERAL_ENQUIRY}>
              General enquiry (all 24)
            </option>
            {PRODUCTS.map((product) => (
              <option key={product.id} value={product.name}>
                {product.name}
              </option>
            ))}
          </select>
        )}
        {field(
          "phone",
          "Phone (optional)",
          <input {...control("phone")} type="tel" autoComplete="tel" />
        )}
        {field(
          "email",
          "Email (optional)",
          <input {...control("email")} type="email" autoComplete="email" />
        )}
      </div>

      {field(
        "message",
        "Quantity or message",
        <textarea
          {...control("message")}
          rows={3}
          required
          placeholder="For example: 5 packs for home, or a monthly supply for my shop"
        />
      )}

      <div className="flex flex-wrap items-center gap-x-5 gap-y-3 pt-1">
        <button
          type="submit"
          className="inline-flex items-center gap-2.5 rounded-full bg-[#D6A342] px-7 py-3.5 text-sm font-bold text-[#073B27] transition-colors hover:bg-[#e4b65a] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D6A342]"
        >
          <WhatsAppIcon className="h-[18px] w-[18px]" />
          Send on WhatsApp
        </button>
        <p className="text-[13px] text-[#4E5B50]">
          Opens WhatsApp with your message ready.
        </p>
      </div>
    </form>
  );
}
