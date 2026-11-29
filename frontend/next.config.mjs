/** @type {import('next').NextConfig} */
const nextConfig = {
  typescript: {
    ignoreBuildErrors: false,
  },
  images: {
    unoptimized: true,
  },
  // Each deploy gets its own id: the installed app compares it with /version to offer the update.
  env: {
    NEXT_PUBLIC_BUILD_ID: new Date().toISOString(),
  },
}

export default nextConfig
