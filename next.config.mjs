/** @type {import('next').NextConfig} */
const nextConfig = {
  async headers() {
    const faviconCache = [
      {
        key: "Cache-Control",
        value: "public, max-age=31536000, immutable",
      },
    ];
    return [
      { source: "/favicon.ico", headers: faviconCache },
      { source: "/favicon.svg", headers: faviconCache },
      { source: "/icon.svg", headers: faviconCache },
      { source: "/icon.png", headers: faviconCache },
      { source: "/apple-icon.png", headers: faviconCache },
    ];
  },
};

export default nextConfig;
