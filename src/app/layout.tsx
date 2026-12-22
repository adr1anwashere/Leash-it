import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Leash-it — Runtime Firewall for AI Coding Agents",
  description:
    "Local-first, $0 runtime firewall and multi-agent mission control that intercepts coding-agent tool calls before execution.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" data-theme="light">
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}
