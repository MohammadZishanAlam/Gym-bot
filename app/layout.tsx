import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "Gymbot — Personal Fitness & Progress Tracker",
  description:
    "Track biometrics, body composition, calorie targets, and training progress across devices.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={inter.className}>
      <body className="antialiased bg-[#09090b] text-zinc-100">{children}</body>
    </html>
  );
}
