import type { Metadata } from "next";
import localFont from "next/font/local";
import { Footer, Header } from "@/components/Chrome";
import { Motion } from "@/components/motion/Motion";
import "./globals.css";

const body = localFont({ src: "./fonts/inter-latin-wght-normal.woff2", weight: "100 900", display: "swap" });
const head = localFont({ src: "./fonts/sora-latin-wght-normal.woff2", weight: "100 800", variable: "--font-head", display: "swap" });
const mono = localFont({ src: "./fonts/jetbrains-mono-latin-wght-normal.woff2", weight: "100 800", variable: "--font-mono", display: "swap" });

export const metadata: Metadata = {
  title: { default: "Evaluation Planner | Head Start Solutions", template: "%s | Evaluation Planner" },
  description:
    "Build a funder-ready evaluation plan in one sitting: readiness check, logic model, questions, design, sample size, measures, budget and a grant-ready evaluation section.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${head.variable} ${mono.variable}`}>
      <body className={body.className}>
        <Header />
        <main>{children}</main>
        <Footer />
        <Motion />
      </body>
    </html>
  );
}
