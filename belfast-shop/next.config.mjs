/** @type {import('next').NextConfig} */
// SHOP_EXPORT=1 ile derlenince sabit dosyalar üretilir ve ana sitenin /shop/ yolunda yayınlanır.
const exportMode = process.env.SHOP_EXPORT === "1";
const basePath = exportMode ? "/shop" : "";

const nextConfig = {
  reactStrictMode: true,
  ...(exportMode && { output: "export", trailingSlash: true }),
  basePath,
  images: { unoptimized: true },
  env: {
    NEXT_PUBLIC_BASE_PATH: basePath,
    NEXT_PUBLIC_SITE_URL: process.env.NEXT_PUBLIC_SITE_URL || (exportMode ? "/" : "http://localhost:5510"),
    // Shop verisi ve görseller: /shop/ altında aynı origin; geliştirmede ana sitenin sunucusu
    NEXT_PUBLIC_API_ORIGIN: exportMode ? "" : process.env.NEXT_PUBLIC_API_ORIGIN || "http://localhost:5510",
  },
};
export default nextConfig;
