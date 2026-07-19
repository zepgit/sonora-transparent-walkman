import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL(process.env.GITHUB_REPOSITORY
    ? `https://${process.env.GITHUB_REPOSITORY.split("/")[0]}.github.io/${process.env.GITHUB_REPOSITORY.split("/")[1].endsWith(".github.io") ? "" : `${process.env.GITHUB_REPOSITORY.split("/")[1]}/`}`
    : "http://localhost:3000"),
  title: "SONORA T–PS1 — Visible Sound",
  description: "An interactive transparent cassette player with real-time WebGL mechanics and local MP3 playback.",
  openGraph: {
    title: "SONORA T–PS1 — Visible Sound",
    description: "A transparent cassette player rendered in real time. Load your own music and watch the mechanics move.",
    images: [{ url: "/og.png", width: 1200, height: 630, alt: "SONORA T–PS1 transparent cassette player" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "SONORA T–PS1 — Visible Sound",
    description: "Interactive WebGL cassette mechanics with local MP3 playback.",
    images: ["/og.png"],
  },
  icons: {
    icon: "/favicon.svg",
    shortcut: "/favicon.svg",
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
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        {children}
      </body>
    </html>
  );
}
