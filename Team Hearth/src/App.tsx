import { useApp } from "@/lib/app-context";
import { AppShell } from "@/components/app-shell";
import { LoginScreen } from "@/components/login-screen";
import { CommandPalette } from "@/components/command-palette";
import { IncomingCall } from "@/components/incoming-call";
import { Toaster } from "@/components/ui/sonner";
import { useState, useEffect } from "react";

export default function App() {
  const { currentUser } = useApp();
  const [showCommandPalette, setShowCommandPalette] = useState(false);
  const [showIncomingCall, setShowIncomingCall] = useState(false);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        setShowCommandPalette(true);
      }
      if (e.key === "Escape") {
        setShowCommandPalette(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  if (!currentUser) {
    return <LoginScreen />;
  }

  return (
    <>
      <AppShell />
      <CommandPalette isOpen={showCommandPalette} onClose={() => setShowCommandPalette(false)} />
      {showIncomingCall && <IncomingCall onClose={() => setShowIncomingCall(false)} />}
      <Toaster />
    </>
  );
}
