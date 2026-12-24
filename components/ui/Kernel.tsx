/** Single wheat kernel, the recurring brand glyph. */
export const KERNEL_PATH = "M0 0C9 -9 9 -25 0 -36C-9 -25 -9 -9 0 0Z";

export function Kernel({ className }: { className?: string }) {
  return (
    <svg viewBox="-9 -36 18 36" aria-hidden="true" className={className} fill="currentColor">
      <path d={KERNEL_PATH} />
    </svg>
  );
}

export function SectionLabel({
  children,
  tone = "light",
}: {
  children: React.ReactNode;
  /** "wall" stays readable on the kitchen wall from morning to dusk. */
  tone?: "light" | "dark" | "wall";
}) {
  return (
    <p
      className={`flex items-center gap-2 text-sm font-semibold ${
        { light: "text-[#397A3D]", dark: "text-[#E4B65A]", wall: "text-[#0E3221]" }[tone]
      }`}
    >
      <Kernel className="h-4 w-2 rotate-[24deg] text-[#D6A342]" />
      {children}
    </p>
  );
}
