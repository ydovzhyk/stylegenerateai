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
        '/review-moderation',
        '/generation-load',
        '/my-gallery',
        '/settings',
        '/lab/',
        '/api/',
        ...(process.env.NODE_ENV === 'production' ? ['/on-the-wall'] : []),
      ],
    },
    sitemap: `${SITE_URL}/sitemap.xml`,
  }
}
