import type { NextConfig } from 'next';

// 静的書き出しのみ。ゲームサーバー・API・外部通信は使わない（設計書 §16）。
const nextConfig: NextConfig = {
  output: 'export',
  trailingSlash: true,
  images: { unoptimized: true },
  devIndicators: false,
};

export default nextConfig;
