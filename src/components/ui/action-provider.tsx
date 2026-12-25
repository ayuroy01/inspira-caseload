"use client";

import { useRouter } from "next/navigation";
import {
  createContext,
  use,
  useCallback,
  useEffect,
  useMemo,
  useState,
  useTransition,
  type ReactNode,
} from "react";
import { send, type ApiRequest } from "@/lib/send";
import { Toast, type Message } from "./toast";
import { useKeptFocus } from "./use-kept-focus";

export type Action = {
  request: ApiRequest;
  /**
   * What to say when it worked, such as "Marked as reviewed.", and how to
   * reverse it. Both can use the endpoint's answer, for ids of new records.
   */
  done: string | ((data: unknown) => string);
  undo?: (data: unknown) => ApiRequest;
};

type ActionContext = {
  /** Saves a change, refreshes the page and offers undo. True if it worked. */
  run: (action: Action) => Promise<boolean>;
  /** Shows a message without saving anything. */
  say: (text: string) => void;
  isBusy: boolean;
  /** What went wrong last time, until the next try. */
  error: string | null;
  clearError: () => void;
};

const Context = createContext<ActionContext | null>(null);

export function useAction(): ActionContext {
  const context = use(Context);
  if (!context) throw new Error("useAction needs an ActionProvider.");
  return context;
}

/** Long enough for a second tap that was meant for a button that just left. */
const SETTLE_MS = 400;

export function ActionProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [message, setMessage] = useState<Message | null>(null);
  const [isSending, setIsSending] = useState(false);
  const [isRefreshing, startRefresh] = useTransition();
  const [isSettling, setIsSettling] = useState(false);
  const [wasRefreshing, setWasRefreshing] = useState(false);
  // Set right here, so there's no moment in between when buttons look ready.
  if (isRefreshing !== wasRefreshing) {
    setWasRefreshing(isRefreshing);
    setIsSettling(!isRefreshing);
  }
  const isBusy = isSending || isRefreshing || isSettling;
  const keepFocus = useKeptFocus();

  // Runs when the new page is there, which is when things have moved.
  useEffect(() => {
    if (!isRefreshing) return;
    return () => {
      keepFocus();
      setTimeout(() => setIsSettling(false), SETTLE_MS);
    };
  }, [isRefreshing, keepFocus]);

  const sendAndRefresh = useCallback(
    async (request: ApiRequest) => {
      setIsSending(true);
      const result = await send(request);
      setIsSending(false);
      if (result.ok) startRefresh(() => router.refresh());
      return result;
    },
    [router],
  );

  const run = useCallback(
    async ({ request, done, undo }: Action) => {
      setMessage(null);
      const result = await sendAndRefresh(request);
      setMessage(
        result.ok
          ? {
              text: typeof done === "string" ? done : done(result.data),
              undo: undo?.(result.data),
            }
          : { text: result.message, isError: true },
      );
      return result.ok;
    },
    [sendAndRefresh],
  );

  // The old message stays until there's an answer, so undo can't get lost.
  const undo = useCallback(
    async (request: ApiRequest) => {
      const result = await sendAndRefresh(request);
      setMessage(
        result.ok
          ? { text: "Undone." }
          : { text: result.message, isError: true, undo: request },
      );
    },
    [sendAndRefresh],
  );

  const say = useCallback((text: string) => setMessage({ text }), []);
  const dismiss = useCallback(() => setMessage(null), []);
  const clearError = useCallback(
    () => setMessage((current) => (current?.isError ? null : current)),
    [],
  );

  const error = message?.isError ? message.text : null;
  const context = useMemo(
    () => ({ run, say, isBusy, error, clearError }),
    [run, say, isBusy, error, clearError],
  );

  return (
    <Context value={context}>
      {children}
      <Toast
        message={message}
        isBusy={isBusy}
        onUndo={undo}
        onDismiss={dismiss}
      />
    </Context>
  );
}
