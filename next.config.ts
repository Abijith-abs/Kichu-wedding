import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // "/" always lands on the default design (/1). Temporary (307) so the default can change later.
  async redirects() {
    return [{ source: "/", destination: "/1", permanent: false }];
  },
  // Allow cross-origin fonts and external images
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "*.public.blob.vercel-storage.com" },
      { protocol: "https", hostname: "fonts.googleapis.com" },
      { protocol: "https", hostname: "fonts.gstatic.com" },
    ],
  },
};

export default nextConfig;
