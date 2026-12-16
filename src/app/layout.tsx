import type { ReactNode } from "react";
import "@fontsource-variable/dm-sans";
import "@fontsource-variable/nunito";
import "./globals.css";
export const metadata = {
  title: "PrepPal • My week",
  description: "Plan, shop and cook a week of meals.",
  appleWebApp: { capable: true, title: "PrepPal" },
};
export const viewport = { themeColor: "#19141f" };
export default function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
