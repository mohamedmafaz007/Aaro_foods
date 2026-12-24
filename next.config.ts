import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    // Every picture is sent resized to the screen it is shown on.
    formats: ["image/webp"],
    qualities: [75, 90],
    // Few sizes, kept for 31 days, so hosting does not keep resizing the same pictures.
    // To change a picture later, save it under a new file name.
    deviceSizes: [640, 828, 1080, 1280, 1920],
    imageSizes: [128, 256, 384],
    minimumCacheTTL: 2678400,
  },
};

export default nextConfig;
