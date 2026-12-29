import { Nunito_Sans } from 'next/font/google'
import { headers } from 'next/headers'
import './globals.css'
import { LanguageProvider } from '@/providers/languageContext'
import { isLocalHostHeader } from '@/utils/local-host'
import ClientLayout from './client-layout'
import StoreProvider from '@/providers/StoreProvider'
import AuthProvider from '@/providers/AuthProvider'
import ToastListener from '../providers/ToastListener'
import { ToastContainer } from 'react-toastify'
import 'react-toastify/dist/ReactToastify.css'
import GenerationQueueListener from '@/components/shared/generation/GenerationQueueListener'

const nunitoSans = Nunito_Sans({
  subsets: ['latin', 'cyrillic'],
  weight: ['400', '500', '600', '700', '800'],
  variable: '--font-nunito-sans',
  display: 'swap',
})

export const metadata = {
  title: 'AI Style Generator',
  description: 'AI painting and interior visualization platform',
  applicationName: 'AI Style Generator',
  manifest: '/site.webmanifest',
  icons: {
    icon: [
      { url: '/favicon.ico', sizes: '48x48' },
      { url: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
      { url: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
    ],
    apple: [
      {
        url: '/icons/apple-touch-icon.png',
        sizes: '180x180',
        type: 'image/png',
      },
    ],
  },
}

export const viewport = {
  themeColor: '#000000',
}

export default async function RootLayout({ children }) {
  const headerStore = await headers()
  const onTheWallEnabled = isLocalHostHeader(
    headerStore.get('x-forwarded-host') || headerStore.get('host'),
  )

  return (
    <html lang="en" data-scroll-behavior="smooth">
      <body className={`${nunitoSans.variable} min-h-screen`}>
        <StoreProvider>
          <LanguageProvider>
            <AuthProvider />
            <ToastListener />
            <GenerationQueueListener />
            <ToastContainer
              position="top-right"
              autoClose={3200}
              closeOnClick
              pauseOnHover
              draggable
              newestOnTop
              theme="dark"
            />
            <ClientLayout onTheWallEnabled={onTheWallEnabled}>
              {children}
            </ClientLayout>
            <div id="modal-root" />
          </LanguageProvider>
        </StoreProvider>
      </body>
    </html>
  )
}
