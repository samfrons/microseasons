import type { Metadata } from 'next'
import { IBM_Plex_Mono, Hanken_Grotesk } from 'next/font/google'
import { Navigation } from '@/components/Navigation'
import { AuthProvider } from '@/components/Auth'
import { FoldOpener } from '@/components/Commons/FoldOpener'
import { isLocale } from '@/i18n/config'
import { LanguageProvider } from '@/i18n/LanguageProvider'
import { getDictionary } from '@/i18n/dictionary'
import { notFound } from 'next/navigation'
import '../globals.css'

const plexMono = IBM_Plex_Mono({
  subsets: ['latin'],
  weight: ['400', '500'],
  variable: '--font-plex-mono',
  display: 'swap',
})

const hanken = Hanken_Grotesk({
  subsets: ['latin'],
  variable: '--font-hanken',
  display: 'swap',
})

type Params = { params: { lang: string } }

export function generateMetadata({ params }: Params): Metadata {
  if (!isLocale(params.lang)) return {}
  return {
    metadataBase: new URL('https://microseasons.xyz'),
    ...getDictionary(params.lang).chrome.meta,
    keywords: ['microseasons', '七十二候', 'microbial fuel cell', 'classroom', 'citizen science', 'open science', 'phenology'],
  }
}

/** Every page is built in English; a translated one asks for the rest itself (`generateStaticParams = everyLocale`). */
export const generateStaticParams = () => [{ lang: 'en' }]

export default function RootLayout({ children, params }: Params & { children: React.ReactNode }) {
  if (!isLocale(params.lang)) notFound()
  return (
    <html lang={params.lang} className={`${plexMono.variable} ${hanken.variable}`}>
      <body className="antialiased">
        <LanguageProvider lang={params.lang} menu={getDictionary(params.lang).chrome.menu}>
          <AuthProvider>
            <Navigation />
            <FoldOpener />
            {children}
          </AuthProvider>
        </LanguageProvider>
      </body>
    </html>
  )
}
