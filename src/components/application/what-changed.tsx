"use client";

import { useMemo, useState } from "react";
import { changesBetween } from "@/lib/application/changes";

/** The new draft with its changes marked. Worked out only once it's opened. */
export function WhatChanged({
  since,
  before,
  after,
}: {
  since: string;
  before: string;
  after: string;
}) {
  const [isOpen, setIsOpen] = useState(false);
  return (
    <details
      className="mt-1"
      onToggle={({ currentTarget }) => setIsOpen(currentTarget.open)}
    >
      <summary className="min-h-11 cursor-pointer content-center font-medium text-brand">
        See what changed since {since}
      </summary>
      {isOpen && <Changes before={before} after={after} />}
    </details>
  );
}

function Changes({ before, after }: { before: string; after: string }) {
  const changes = useMemo(() => changesBetween(before, after), [before, after]);
  if (!changes) {
    return (
      <p className="border-l-2 border-line pl-4 text-soft">
        Too different to compare word by word. This is mostly new writing.
      </p>
    );
  }
  if (changes.every(({ kind }) => kind === "same")) {
    return (
      <p className="border-l-2 border-line pl-4 text-soft">
        Nothing. The words are the same.
      </p>
    );
  }
  return (
    <div className="space-y-3 border-l-2 border-line pl-4">
      <p className="text-soft">
        <ins className="bg-ok-tint text-ok">New words</ins> are underlined.{" "}
        <del>Old ones</del> are crossed out.
      </p>
      <p className="whitespace-pre-line">
        {changes.map(({ kind, text }, index) => {
          if (kind === "added") {
            return (
              <ins key={index} className="bg-ok-tint text-ok">
                {text}
              </ins>
            );
          }
          if (kind === "removed") {
            return (
              <del key={index} className="text-soft">
                {text}
              </del>
            );
          }
          return text;
        })}
      </p>
    </div>
  );
}
