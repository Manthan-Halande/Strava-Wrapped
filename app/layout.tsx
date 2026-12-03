import type { Metadata } from "next";
import "@fontsource/dm-sans/400.css";
import "@fontsource/dm-sans/500.css";
import "@fontsource/dm-sans/600.css";
import "@fontsource/dm-sans/700.css";
import "@fontsource/barlow-condensed/600.css";
import "@fontsource/barlow-condensed/700.css";
import "./globals.css";
export const metadata: Metadata = {
  title: "Your Grind Mode — Your training, wrapped.",
  icons: { icon: "/favicon.svg" },
  applicationName: "Your Grind Mode",
  description:
    "Turn your Strava year into a collection worth sharing. A local, open-source studio for your yearly grind.",
};
export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
