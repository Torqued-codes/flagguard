/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Allow build without Flagsmith env key (uses offline fallback)
  env: {
    NEXT_PUBLIC_FLAGSMITH_ENV_KEY: process.env.NEXT_PUBLIC_FLAGSMITH_ENV_KEY || '',
  },
}

module.exports = nextConfig
