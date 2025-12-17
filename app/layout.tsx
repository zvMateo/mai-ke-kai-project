import type React from "react"
import type { Metadata, Viewport } from "next"
import { Poppins, Inter } from "next/font/google"
import { Analytics } from "@vercel/analytics/next"
import "./globals.css"

// <CHANGE> Using Poppins for headings and Inter for body text - tropical/modern feel
const poppins = Poppins({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-poppins",
})

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
})

export const metadata: Metadata = {
  title: {
    default: "Mai Ke Kai Surf House | Costa Rica",
    template: "%s | Mai Ke Kai",
  },
  description:
    "Boutique surf hotel in Costa Rica. Book your surf experience with lessons, tours, and comfortable accommodation for 18 guests.",
  keywords: ["surf hotel", "Costa Rica", "surf lessons", "boutique hotel", "surf house"],
  authors: [{ name: "Mai Ke Kai Surf House" }],
  openGraph: {
    title: "Mai Ke Kai Surf House",
    description: "Your surf paradise in Costa Rica",
    type: "website",
    locale: "en_US",
  },
    generator: 'v0.app'
}

export const viewport: Viewport = {
  themeColor: "#2B96CB",
  width: "device-width",
  initialScale: 1,
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en" className={`${poppins.variable} ${inter.variable}`}>
      <body className="font-sans antialiased">
        {children}
        <Analytics />
      </body>
    </html>
  )
}
