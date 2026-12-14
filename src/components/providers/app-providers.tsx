"use client";

import { useEffect, useState, type ReactNode } from "react";
import { Provider } from "react-redux";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "sonner";
import { Spotlight } from "@/components/motion/spotlight";
import { ApiError } from "@/lib/api/errors";
import { makeStore, type AppStore } from "@/store";
import { hydrateUi, UI_STORAGE_KEY } from "@/store/ui-slice";

function makeQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 30_000,
        gcTime: 5 * 60_000,
        refetchOnWindowFocus: false,
        retry: (count, error) => {
          if (error instanceof ApiError && error.status >= 400 && error.status < 500) return false;
          return count < 2;
        },
      },
      mutations: { retry: false },
    },
  });
}

export function AppProviders({ children }: { children: ReactNode }) {
  const [store] = useState<AppStore>(() => makeStore());
  const [queryClient] = useState(makeQueryClient);

  // Hydrate persisted UI preferences after mount (avoids SSR/CSR mismatch) and persist changes.
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(UI_STORAGE_KEY) ?? "{}") as { sidebarCollapsed?: unknown };
      store.dispatch(hydrateUi({ sidebarCollapsed: saved.sidebarCollapsed === true }));
    } catch {
      store.dispatch(hydrateUi({}));
    }
    return store.subscribe(() => {
      const { ui } = store.getState();
      if (!ui.hydrated) return;
      try {
        localStorage.setItem(UI_STORAGE_KEY, JSON.stringify({ sidebarCollapsed: ui.sidebarCollapsed }));
      } catch {}
    });
  }, [store]);

  return (
    <Provider store={store}>
      <QueryClientProvider client={queryClient}>
        {children}
        <Spotlight />
        <Toaster
          position="bottom-right"
          closeButton
          toastOptions={{
            className: "font-sans",
            style: {
              background: "var(--surface)",
              color: "var(--fg)",
              border: "1px solid var(--border)",
              borderRadius: "14px",
              boxShadow: "var(--shadow)",
            },
          }}
        />
      </QueryClientProvider>
    </Provider>
  );
}
