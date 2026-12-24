import type { Metadata } from "next";
import { Lexend, Source_Sans_3 } from "next/font/google";
import { cookies } from "next/headers";
import { connection } from "next/server";
import { SiteFooter } from "@/components/shell/site-footer";
import { SiteHeader } from "@/components/shell/site-header";
import { SHELL } from "@/components/shell/width";
import { ActionProvider } from "@/components/ui/action-provider";
import { readTheme, THEME_COOKIE } from "@/lib/theme";
import "./globals.css";

const lexend = Lexend({
  subsets: ["latin"],
  weight: "600",
  variable: "--font-lexend",
});
const sourceSans = Source_Sans_3({
  subsets: ["latin"],
  variable: "--font-source-sans",
});

export const metadata: Metadata = {
  title: { default: "This week | Caseload", template: "%s | Caseload" },
  description: "A weekly review for medical school admissions counselors.",
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  // Builds every page on request, so its scripts carry that request's code
  // from src/proxy.ts.
  await connection();
  // Read on the server, so the page never flashes the wrong colors.
  const theme = readTheme((await cookies()).get(THEME_COOKIE)?.value);

  return (
    <html
      lang="en"
      data-theme={theme}
      className={`${lexend.variable} ${sourceSans.variable}`}
    >
      <body className="bg-page font-sans text-ink tabular-nums antialiased">
        <a
          href="#main"
          className="sr-only z-30 rounded-lg bg-card px-4 py-3 focus:not-sr-only focus:fixed focus:top-2 focus:left-2"
        >
          Skip to the main content
        </a>
        <ActionProvider>
          <SiteHeader theme={theme} />
          <main id="main" className={`${SHELL} pt-6 pb-12 sm:pt-10 lg:pt-6`}>
            {children}
          </main>
          <SiteFooter />
        </ActionProvider>
      </body>
    </html>
  );
}
