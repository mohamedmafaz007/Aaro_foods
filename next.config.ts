import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    // Source packs are 1-1.6 MB PNGs; let Next serve resized modern formats.
    formats: ["image/webp"],
    qualities: [75],
    // Few sizes, kept for 31 days, so hosting does not keep resizing the same pictures.
    // To change a picture later, save it under a new file name.
    deviceSizes: [640, 828, 1080, 1280, 1920],
    imageSizes: [128, 256, 384],
    minimumCacheTTL: 2678400,
  },
};

export default nextConfig;
