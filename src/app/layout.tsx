import type { Metadata } from "next";
import { Figtree } from "next/font/google";
import { SiteHeader } from "@/components/shell/site-header";
import { ActionProvider } from "@/components/ui/action-provider";
import "./globals.css";

const figtree = Figtree({ subsets: ["latin"], variable: "--font-figtree" });

export const metadata: Metadata = {
  title: { default: "This week | Caseload", template: "%s | Caseload" },
  description: "A weekly review for medical school admissions counselors.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={figtree.variable}>
      <body className="bg-page font-sans text-ink antialiased">
        <a
          href="#main"
          className="sr-only z-30 rounded-xl bg-card px-4 py-3 focus:not-sr-only focus:fixed focus:top-2 focus:left-2"
        >
          Skip to the main content
        </a>
        <ActionProvider>
          <SiteHeader />
          <main
            id="main"
            className="mx-auto max-w-4xl px-4 pt-6 pb-28 sm:pt-10"
          >
            {children}
          </main>
        </ActionProvider>
      </body>
    </html>
  );
}
