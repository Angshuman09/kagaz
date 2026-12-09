import type { Metadata } from "next";
import { Fraunces, Inter } from "next/font/google";
import ConvexClientProvider from "@/components/ConvexClientProvider";
import { ClerkProvider } from "@clerk/nextjs";
import { Toaster } from "@/components/ui/sonner";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

const fraunces = Fraunces({
  variable: "--font-fraunces",
  subsets: ["latin"],
  weight: ["400", "500"],
  style: ["normal", "italic"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "Kagaz",
  description: "Your intelligent notebook for any document.",
  icons: "/logo.png",
  openGraph: {
    title: "Kagaz",
    description: "Your intelligent notebook for any document.",
    url: "https://kagaz-notes.vercel.app",
    siteName: "Kagaz",
    images: [
      {
        url: "/home-page.png",
        width: 1200,
        height: 630,
      },
    ],
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Kagaz",
    description: "Your intelligent notebook for any document.",
    images: ["/home-page.png"],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body
        className={`${inter.variable} ${fraunces.variable} bg-[var(--bg)] font-sans text-[var(--ink)] antialiased`}
      >
        <ClerkProvider dynamic>
          <ConvexClientProvider>{children}</ConvexClientProvider>
        </ClerkProvider>
        <Toaster />
      </body>
    </html>
  );
}
