import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { AppProvider } from "@/lib/app-context";
import { UIProvider } from "@/lib/ui-context";
import { Toaster } from "@/components/ui/sonner";
import App from "./App";
import "./styles.css";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <AppProvider>
      <UIProvider>
        <App />
        <Toaster />
      </UIProvider>
    </AppProvider>
  </StrictMode>
);
