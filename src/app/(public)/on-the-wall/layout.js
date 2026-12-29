import { headers } from 'next/headers'
import { notFound } from 'next/navigation'
import { isLocalHostHeader } from '@/utils/local-host'

export default async function OnTheWallLayout({ children }) {
  const headerStore = await headers()
  const host = headerStore.get('x-forwarded-host') || headerStore.get('host')
  if (!isLocalHostHeader(host)) notFound()
  return children
}
