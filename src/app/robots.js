const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL || 'https://aistylegenerator.com'

export default function robots() {
  return {
    rules: {
      userAgent: '*',
      allow: '/',
      disallow: [
        '/ready-template',
        '/photo-lab-preview',
        '/imagine-preview',
        '/animate-preview',
        '/cost-report',
        '/error-logs',
        '/generation-load',
        '/my-gallery',
        '/settings',
        '/lab/',
        '/api/',
      ],
    },
    sitemap: `${SITE_URL}/sitemap.xml`,
  }
}
