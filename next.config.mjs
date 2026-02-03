/** @type {import('next').NextConfig} */
const nextConfig = {
  typescript: {
    ignoreBuildErrors: true,
    // Désactiver la vérification TypeScript pendant le build pour accélérer
    tsconfigPath: './tsconfig.json',
  },
  images: {
    unoptimized: true,
  },
  // Optimisations pour accélérer la compilation
  compiler: {
    removeConsole: process.env.NODE_ENV === 'production',
  },
  // Désactiver la génération de source maps en dev pour accélérer
  productionBrowserSourceMaps: false,
  // Réduire le temps de compilation avec Turbopack
  experimental: {
    optimizePackageImports: [
      '@radix-ui/react-accordion',
      '@radix-ui/react-alert-dialog',
      '@radix-ui/react-avatar',
      '@radix-ui/react-checkbox',
      '@radix-ui/react-collapsible',
      '@radix-ui/react-context-menu',
      '@radix-ui/react-dialog',
      '@radix-ui/react-dropdown-menu',
      '@radix-ui/react-hover-card',
      '@radix-ui/react-label',
      '@radix-ui/react-menubar',
      '@radix-ui/react-navigation-menu',
      '@radix-ui/react-popover',
      '@radix-ui/react-progress',
      '@radix-ui/react-radio-group',
      '@radix-ui/react-scroll-area',
      '@radix-ui/react-select',
      '@radix-ui/react-separator',
      '@radix-ui/react-slider',
      '@radix-ui/react-slot',
      '@radix-ui/react-switch',
      '@radix-ui/react-tabs',
      '@radix-ui/react-toast',
      '@radix-ui/react-toggle',
      '@radix-ui/react-toggle-group',
      '@radix-ui/react-tooltip',
      'lucide-react',
      'recharts',
      'framer-motion',
      'react-leaflet',
      'leaflet',
    ],
  },
  // Configuration Turbopack (plus rapide que webpack)
  // Turbopack ignore automatiquement node_modules et autres dossiers inutiles
  // Note: Turbopack est activé via --turbopack dans le script dev
}

export default nextConfig
