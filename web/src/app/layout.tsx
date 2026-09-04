"use client";

import { Inter } from "next/font/google";
import "./globals.css";
import { AppProvider } from "@/context/AppContext";

const inter = Inter({ subsets: ["latin"] });

function MainContent({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen flex w-full bg-slate-50 text-slate-900 antialiased">
      <div className="flex-1 flex flex-col min-w-0">
        {children}
      </div>
    </div>
  );
}


export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        <title>NER SafeRoute — Logistics & Accessibility Intelligence Platform | Team The Alchemists</title>
        <meta name="description" content="Smart Logistics & Accessibility Intelligence Platform for Northeast India" />
      </head>
      <body className={inter.className}>
        <AppProvider>
          <MainContent>{children}</MainContent>
        </AppProvider>
      </body>
    </html>
  );
}
