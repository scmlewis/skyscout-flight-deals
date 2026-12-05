import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "SkyScout · 航線票價追蹤 | Fare Tracker",
  description:
    "即時追蹤香港、大灣區及亞太航線來回票價。支援連 20kg 寄艙行李比較、公眾假期規劃、90 日價格走勢及目標價通知。",
  manifest: "/manifest.json",
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#fafafa" },
    { media: "(prefers-color-scheme: dark)", color: "#09090b" },
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-HK" className="dark" suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `
              try {
                const t = localStorage.getItem('skyscout-theme');
                if (t === 'light') document.documentElement.classList.remove('dark');
                else if (t === 'dark') document.documentElement.classList.add('dark');
              } catch {}
            `,
          }}
        />
      </head>
      <body className="min-h-screen font-sans text-zinc-900 dark:text-zinc-100 selection:bg-blue-600/20 selection:text-blue-700 dark:selection:text-blue-300">
        {children}
      </body>
    </html>
  );
}
