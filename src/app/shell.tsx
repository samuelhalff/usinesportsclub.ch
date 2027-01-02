import { SiteNews } from "@/components/site-news";
import { PhotoMasks } from "@/components/photo-masks";
import "./styles.css";
import "./discovery.css";
import "./photography.css";
import "./layout.css";
import "./theme.css";
import "./language.css";
import "./editorial.css";
import "./collections.css";
import "./navigation.css";
import "./controls.css";
export const viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f6f3ed" },
    { media: "(prefers-color-scheme: dark)", color: "#181715" },
  ],
};
export default function Shell({
  children,
  locale,
}: {
  locale: string;
  children: React.ReactNode;
}) {
  return (
    <html lang={locale + "-CH"} suppressHydrationWarning>
      <head>
        {process.env.NEXT_PUBLIC_SITE_MODE === "official" && (
          <>
            <meta
              name="google-site-verification"
              content="BDr5dUtV4lQnITRvoK3kdM5EqqKYe0zdF7hB1lai6eI"
            />
            <meta
              name="google-site-verification"
              content="_AyEm4PLTihxEIBMl9kVwCsnDcNuwTDR-_WixqsjvG4"
            />
          </>
        )}
        <link
          rel="preload"
          href="/m.woff2"
          as="font"
          type="font/woff2"
          crossOrigin="anonymous"
        />
        <script
          dangerouslySetInnerHTML={{
            __html: `try{const m=localStorage.getItem("usine-theme");if(m==="light"||m==="dark")document.documentElement.dataset.theme=m}catch{}`,
          }}
        />
      </head>
      <body>
        <a className="skip" href="#decouvrir">
          {locale === "fr" ? "Aller au contenu" : "Skip to content"}
        </a>
        <SiteNews locale={locale} />
        <PhotoMasks /> {children}
      </body>
    </html>
  );
}
