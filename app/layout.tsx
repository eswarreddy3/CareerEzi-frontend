import type { Metadata, Viewport } from 'next'
import localFont from 'next/font/local'
import { Analytics } from '@vercel/analytics/next'
import { Toaster } from '@/components/ui/sonner'
import { ThemeProvider } from '@/components/theme-provider'
import { CookieConsent } from '@/components/cookie-consent'
import './globals.css'

const GA_ID = process.env.NEXT_PUBLIC_GA_ID

// Fonts are kept in app/fonts (SIL Open Font License, see the OFL files there),
// so the build never has to download them from Google.
const plusJakarta = localFont({
  src: './fonts/plus-jakarta-sans.woff2',
  variable: '--font-plus-jakarta',
  weight: '200 800',
  display: 'swap',
})

const outfit = localFont({
  src: './fonts/outfit.woff2',
  variable: '--font-outfit',
  weight: '100 900',
  display: 'swap',
})

const jetbrainsMono = localFont({
  src: './fonts/jetbrains-mono.woff2',
  variable: '--font-jetbrains',
  weight: '100 800',
  display: 'swap',
})

export const metadata: Metadata = {
  title: 'CareerEzi - Placement Preparation Platform',
  description: 'CareerEzi — Placement preparation platform by Fynity Innovations',
  generator: 'v0.app',
  icons: {
    icon: [
      { url: '/icon-192.png', type: 'image/png' },
    ],
    apple: '/apple-icon-180.png',
  },
}

export const viewport: Viewport = {
  themeColor: '#4F46E5',
  width: 'device-width',
  initialScale: 1,
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={`${plusJakarta.variable} ${outfit.variable} ${jetbrainsMono.variable} font-sans antialiased`}>
        <ThemeProvider
          attribute="class"
          defaultTheme="dark"
          storageKey="careerezi-theme"
          disableTransitionOnChange={false}
        >
          {children}
          <Toaster />
          <Analytics />
          <CookieConsent gaId={GA_ID} />
        </ThemeProvider>
      </body>
    </html>
  )
}
