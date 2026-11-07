import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Lora, Poppins } from "next/font/google";
import "../globals.css";

const poppins = Poppins({ variable: "--font-poppins", subsets: ["latin"], weight: ["400", "500", "600", "700"] });
const lora = Lora({ variable: "--font-lora", subsets: ["latin"], style: ["normal", "italic"] });

export const metadata: Metadata = {
  title: { default: "Fiskalis Staff", template: "%s · Fiskalis Staff" },
  robots: { index: false, follow: false, nocache: true },
  referrer: "no-referrer",
};

/**
 * Root layout of the admin panel. Only reachable on ADMIN_HOST (the proxy
 * maps "/x" there to app/admin/x and answers 404 for /admin elsewhere).
 */
export default function AdminRootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${poppins.variable} ${lora.variable} h-full antialiased`}>
      <body className="min-h-full bg-[#f1ebe2] font-sans text-navy">{children}</body>
    </html>
  );
}
