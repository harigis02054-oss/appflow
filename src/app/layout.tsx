import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "AppFlow — Release Platform",
  description: "Automated mobile application lifecycle & release platform",
  icons: {
    icon: [
      { url: "/appflow-icon.png", sizes: "256x256", type: "image/png" },
      { url: "/icon.png", sizes: "32x32", type: "image/png" },
    ],
    apple: [
      { url: "/apple-icon.png", sizes: "180x180", type: "image/png" },
    ],
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased" suppressHydrationWarning>
      <head>
        <link rel="icon" href="/appflow-icon.png?v=3" type="image/png" sizes="256x256" />
        <link rel="shortcut icon" href="/appflow-icon.png?v=3" type="image/png" />
        <link rel="apple-touch-icon" href="/apple-icon.png?v=3" sizes="180x180" />
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var t=localStorage.getItem('appflow-theme');var s=window.matchMedia('(prefers-color-scheme: dark)').matches;var isDark=(t==='dark'||(!t&&s));if(isDark){document.documentElement.classList.add('dark');document.documentElement.classList.remove('light');document.documentElement.style.colorScheme='dark';}else{document.documentElement.classList.add('light');document.documentElement.classList.remove('dark');document.documentElement.style.colorScheme='light';}}catch(e){}})();`,
          }}
        />
      </head>
      <body className="min-h-full bg-[var(--bg)] text-[var(--text)] transition-colors duration-150">
        {children}
      </body>
    </html>
  );
}
