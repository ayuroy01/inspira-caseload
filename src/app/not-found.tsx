import type { Metadata } from "next";
import Link from "next/link";
import { buttonLook } from "@/components/ui/button-look";

export const metadata: Metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <>
      <h1 className="text-3xl font-semibold">We can&apos;t find that page</h1>
      <p className="mt-2 mb-5">The link may be old, or the student moved on.</p>
      <Link href="/" className={buttonLook("primary")}>
        Go to this week
      </Link>
    </>
  );
}
