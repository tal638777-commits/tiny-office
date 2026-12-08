import { createContext, useContext, useState, ReactNode } from "react";

interface UIContextType {
  mobileNavOpen: boolean;
  setMobileNavOpen: (open: boolean) => void;
  sidebarPosition: "left" | "right";
  setSidebarPosition: (position: "left" | "right") => void;
}

const UIContext = createContext<UIContextType | undefined>(undefined);

export function UIProvider({ children }: { children: ReactNode }) {
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [sidebarPosition, setSidebarPosition] = useState<"left" | "right">("left");

  return (
    <UIContext.Provider value={{ mobileNavOpen, setMobileNavOpen, sidebarPosition, setSidebarPosition }}>
      {children}
    </UIContext.Provider>
  );
}

export function useUI() {
  const context = useContext(UIContext);
  if (!context) throw new Error("useUI must be used within a UIProvider");
  return context;
}
