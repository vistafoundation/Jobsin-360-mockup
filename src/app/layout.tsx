import type { Metadata } from "next";
import "./globals.css";
import "./portfolio-addons.css";

export const metadata: Metadata = {
  title: "JOBSIN-360 | Sign in & Log in",
  description:
    "JOBSIN-360 Learn Grow Connect — One identity. More possibilities. Interactive authentication and onboarding demo.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" style={{ colorScheme: "light" }}>
      <body className="bg-[#eef3f2] text-[#183638] antialiased">{children}</body>
    </html>
  );
}
