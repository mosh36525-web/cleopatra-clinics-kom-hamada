import type { Metadata } from "next";
import { Cairo } from "next/font/google";
import "./globals.css";

const cairo = Cairo({
  subsets: ["arabic", "latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-cairo",
});

export const metadata: Metadata = {
  title: {
    default: "عيادات كليوباترا | مجمع طبي متكامل في كوم حمادة",
    template: "%s | عيادات كليوباترا - كوم حمادة",
  },
  description:
    "مجمع عيادات كليوباترا في كوم حمادة بمحافظة البحيرة: عيادات النساء والتوليد، الأسنان، الباطنة، الغدد والسكر، الكلى، والأطفال، بالإضافة إلى معمل التحاليل وأشعة 4D.",
  keywords: [
    "عيادات كليوباترا",
    "Cleopatra Clinics",
    "كوم حمادة",
    "البحيرة",
    "حجز دكتور كوم حمادة",
    "أشعة 4D كوم حمادة",
    "معمل تحاليل كوم حمادة",
  ],
  openGraph: {
    title: "عيادات كليوباترا | مجمع طبي متكامل في كوم حمادة",
    description:
      "احجز موعدك في مجمع عيادات كليوباترا بكوم حمادة: عيادات متخصصة، معمل تحاليل، وأشعة 4D.",
    locale: "ar_EG",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ar" dir="rtl" className={cairo.variable}>
      <body className="font-sans antialiased">{children}</body>
    </html>
  );
}
