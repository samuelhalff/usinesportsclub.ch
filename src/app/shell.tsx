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
        <PhotoMasks /> {children}
      </body>
    </html>
  );
}
