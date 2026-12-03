import { Geist, Geist_Mono } from "next/font/google";
import { themeBootstrap } from "@/lib/theme"
import { FeedbackNotice } from "@/components/common/FeedbackNotice"
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata = {
  title: "kitabsakti",
  description: "Dokumentasi API, arsitektur sistem, dan SOP.",
};

export default function RootLayout({ children }) {
  return (
    <html
      lang="id"
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeBootstrap }} />
      </head>
      <body className="min-h-full flex flex-col">{children}<FeedbackNotice /></body>
    </html>
  );
}
