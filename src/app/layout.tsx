import type { Metadata } from "next";
import "./globals.css";
import { SmartLabProvider } from "@/components/SmartLabProvider";
import { AppShell } from "@/components/AppShell";

export const metadata: Metadata = {
  title: "SmartLab AI — Intelligent Laboratory Equipment Detection System",
  description:
    "Identify laboratory equipment in real time using webcam or uploaded images powered by Roboflow Workflows and Next.js.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className="dark" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=JetBrains+Mono:wght@400;500;600&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="font-sans min-h-screen">
        <SmartLabProvider>
          <AppShell>{children}</AppShell>
        </SmartLabProvider>
      </body>
    </html>
  );
}
