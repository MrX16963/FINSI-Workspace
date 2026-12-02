import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "FINSI",
  description: "Personal portfolio record keeping",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
