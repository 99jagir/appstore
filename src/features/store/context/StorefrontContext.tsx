import { createContext, useContext, type ReactNode } from "react";
import type { useStorefront } from "../hooks/useStorefront";

type StorefrontState = ReturnType<typeof useStorefront>;

const StorefrontContext = createContext<StorefrontState | null>(null);

export function StorefrontProvider({
  value,
  children,
}: {
  value: StorefrontState;
  children: ReactNode;
}) {
  return <StorefrontContext.Provider value={value}>{children}</StorefrontContext.Provider>;
}

export function useStorefrontContext() {
  const context = useContext(StorefrontContext);
  if (!context) {
    throw new Error("useStorefrontContext must be used within StorefrontProvider");
  }
  return context;
}
