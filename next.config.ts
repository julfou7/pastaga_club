import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The installed game must load the latest version each time it opens.
  async headers() {
    return [
      { source: "/", headers: [{ key: "Cache-Control", value: "no-cache" }] },
    ];
  },
};

export default nextConfig;
