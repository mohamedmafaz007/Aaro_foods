import Link from "next/link";

export default function NotFound() {
  return (
    <main className="flex min-h-svh flex-col items-start justify-center gap-6 px-6 sm:px-[12vw]">
      <h1 className="max-w-3xl font-serif text-5xl leading-[1.02] font-semibold text-[#123D28] sm:text-7xl">
        This shelf is empty.
      </h1>
      <p className="max-w-md text-base leading-relaxed text-[#4E5B50]">
        The page you were looking for is not here. All 24 Aaro Foods packs are on the home page.
      </p>
      <Link
        href="/#products"
        className="btn-fill rounded-full bg-[#123D28] px-7 py-3.5 text-sm font-semibold text-[#FAF5E9]"
      >
        See all products
      </Link>
    </main>
  );
}
