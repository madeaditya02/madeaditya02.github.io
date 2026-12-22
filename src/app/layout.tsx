import type { Metadata } from "next";
import { Nunito } from "next/font/google";
import "./globals.css";

const nunito = Nunito({
  subsets: ["latin"],
  variable: "--font-nunito",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Portfolio",
  description:
    "This is my personal portfolio website which gives a lot of information about me",
  authors: [{ name: "Made Aditya" }],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="scroll-smooth">
      <body suppressHydrationWarning className={`${nunito.variable} font-nunito antialiased`}>{children}</body>
    </html>
  );
}
