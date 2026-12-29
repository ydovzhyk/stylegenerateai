const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL || 'https://aistylegenerator.com'

const PUBLIC_ROUTES = [
  '',
  '/create-your-look',
  '/photo-lab',
  '/imagine',
  '/animate',
  ...(process.env.NODE_ENV === 'production' ? [] : ['/on-the-wall']),
  '/pricing',
  '/terms',
  '/privacy',
  '/login',
  '/register',
]

export default function sitemap() {
  const lastModified = new Date()

  return PUBLIC_ROUTES.map((path) => ({
    url: `${SITE_URL}${path}`,
    lastModified,
    changeFrequency: path === '/terms' || path === '/privacy' ? 'monthly' : 'weekly',
    priority:
      path === ''
        ? 1
        : path === '/terms' || path === '/privacy'
          ? 0.4
          : 0.7,
  }))
}
