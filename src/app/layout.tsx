import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "ClipCheck · Simulated Video Reviewer",
  description:
    "Test a short video on 5,000 simulated viewers before you post. See predicted views, likes, saves, shares and watch time.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
