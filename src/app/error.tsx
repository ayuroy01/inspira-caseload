"use client";

import { Button } from "@/components/ui/button";

export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <>
      <h1 className="text-3xl font-semibold">This page didn&apos;t load</h1>
      <p className="mt-2 mb-5">Nothing was lost. Trying again usually works.</p>
      <Button look="primary" onClick={reset}>
        Try again
      </Button>
    </>
  );
}
