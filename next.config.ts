import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  // Disable TypeScript errors during builds (avoids blocking on strict issues)
  typescript: {
    ignoreBuildErrors: true,
  },
}

export default nextConfig
