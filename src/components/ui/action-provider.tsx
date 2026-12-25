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

export type Action = {
  /** Several are sent one after the other. */
  request: ApiRequest | ApiRequest[];
  /**
   * What to say when it worked, such as "Marked as reviewed.", and how to
   * reverse it. Both can use the endpoint's answer, for ids of new records.
   */
  done: string | ((data: unknown) => string);
  undo?: (data: unknown) => ApiRequest | ApiRequest[];
};

type Message = {
  text: string;
  isError: boolean;
  undo?: ApiRequest | ApiRequest[];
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

const MESSAGE_SECONDS = 10;

export function ActionProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [message, setMessage] = useState<Message | null>(null);
  const [isSending, setIsSending] = useState(false);
  const [isRefreshing, startRefresh] = useTransition();
  const isBusy = isSending || isRefreshing;

  const run = useCallback(
    async ({ request, done, undo }: Action) => {
      setIsSending(true);
      setMessage(null);
      let data: unknown;
      for (const next of [request].flat()) {
        const result = await send(next);
        if (!result.ok) {
          setIsSending(false);
          setMessage({ text: result.message, isError: true });
          return false;
        }
        data = result.data;
      }
      setIsSending(false);
      setMessage({
        text: typeof done === "string" ? done : done(data),
        isError: false,
        undo: undo?.(data),
      });
      startRefresh(() => router.refresh());
      return true;
    },
    [router],
  );

  useEffect(() => {
    if (!message || message.isError) return;
    const timer = setTimeout(() => setMessage(null), MESSAGE_SECONDS * 1000);
    return () => clearTimeout(timer);
  }, [message]);

  const say = useCallback(
    (text: string) => setMessage({ text, isError: false }),
    [],
  );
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
      {/* Always on the page, so screen readers announce what appears in it. */}
      <div
        role="status"
        className="pointer-events-none fixed inset-x-0 bottom-0 z-20 flex justify-center p-4"
      >
        {message && (
          <div className="pointer-events-auto flex w-full max-w-md items-center justify-between gap-3 rounded-lg border border-line bg-toast py-2 pr-2 pl-5 text-white shadow-lg">
            <p className="py-2">{message.text}</p>
            {message.undo ? (
              <MessageButton
                disabled={isBusy}
                onClick={() =>
                  message.undo &&
                  void run({ request: message.undo, done: "Undone." })
                }
              >
                Undo
              </MessageButton>
            ) : (
              <MessageButton onClick={() => setMessage(null)}>OK</MessageButton>
            )}
          </div>
        )}
      </div>
    </Context>
  );
}

function MessageButton(props: {
  children: ReactNode;
  disabled?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      className="min-h-11 shrink-0 rounded-lg px-4 font-semibold underline underline-offset-4 hover:bg-white/10 focus-visible:outline-white"
      {...props}
    />
  );
}
