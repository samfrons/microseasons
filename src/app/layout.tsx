import type { Metadata } from 'next'
import { Inter, IBM_Plex_Mono, Hanken_Grotesk } from 'next/font/google'
import { Navigation } from '@/components/Navigation'
import { AuthProvider, AuthModal } from '@/components/Auth'
import './globals.css'

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-geist-sans',
  display: 'swap',
  preload: false,
  adjustFontFallback: true,
})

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

export const metadata: Metadata = {
  title: 'Microseasons | An open calendar of living ground',
  description: 'An open blueprint for a calendar a community writes about its own ground: local microseasons, living mud cells read once per season, and every reading shared in an open scientific record.',
  keywords: ['microseasons', '七十二候', 'microbial fuel cell', 'classroom', 'citizen science', 'open science', 'phenology'],
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" className={`${inter.variable} ${plexMono.variable} ${hanken.variable}`}>
      <body className="antialiased">
        <AuthProvider>
          <Navigation />
          <AuthModal />
          {children}
        </AuthProvider>
      </body>
    </html>
  )
}
