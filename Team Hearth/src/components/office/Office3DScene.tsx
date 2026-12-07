import { useEffect, useRef, useState } from "react";
import { useApp } from "@/lib/app-context";
import type { TeamUser } from "@/lib/sample-data";

export function Office3DScene({ className = "" }: { className?: string }) {
  const { users } = useApp();
  const mountRef = useRef<HTMLDivElement>(null);
  const [initialized, setInitialized] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!mountRef.current) return;

    let mounted = true;
    let office3d: any = null;

    async function initOffice3D() {
      try {
        // Load the office3d script if not already loaded
        if (typeof window !== "undefined" && !(window as any).office3d) {
          await loadOffice3DScript();
        }

        if (!mounted) return;

        office3d = (window as any).office3d;
        
        if (office3d) {
          // Initialize the office3d if not already done
          if (typeof office3d.startAnimating === "function") {
            office3d.startAnimating();
          }
          setInitialized(true);
        } else {
          setError("3D office unavailable, falling back to 2D");
        }
      } catch (e) {
        console.error("3D office unavailable:", e);
        if (mounted) {
          setError("3D office unavailable, falling back to 2D");
        }
      }
    }

    function loadOffice3DScript(): Promise<void> {
      return new Promise((resolve, reject) => {
        // Check if script is already loaded
        const existingScript = document.querySelector('script[src*="office3d"]');
        if (existingScript) {
          // Wait for office3d to be available
          const checkReady = setInterval(() => {
            if ((window as any).office3d) {
              clearInterval(checkReady);
              resolve();
            }
          }, 100);
          setTimeout(() => {
            clearInterval(checkReady);
            reject(new Error("office3d script timeout"));
          }, 10000);
          return;
        }

        const script = document.createElement("script");
        script.type = "module";
        script.src = "/js/office3d.js";
        script.onload = () => {
          // Wait for office3d to be initialized
          const checkReady = setInterval(() => {
            if ((window as any).office3d) {
              clearInterval(checkReady);
              resolve();
            }
          }, 100);
          setTimeout(() => {
            clearInterval(checkReady);
            reject(new Error("office3d initialization timeout"));
          }, 10000);
        };
        script.onerror = () => reject(new Error("Failed to load office3d.js"));
        document.head.appendChild(script);
      });
    }

    function updateUsers() {
      if (office3d && office3d.update) {
        office3d.update(users);
      }
    }

    function animate() {
      if (!mounted) return;
      if (office3d && office3d.startAnimating) {
        office3d.startAnimating();
      }
    }

    let mounted = true;
    let office3d: any = null;

    initOffice3D().then(() => {
      if (mounted) {
        updateUsers();
        animate();
      }
    });

    // Update users when they change
    const updateInterval = setInterval(() => {
      if (mounted && office3d) {
        updateUsers();
      }
    }, 1000);

    return () => {
      mounted = false;
      clearInterval(updateInterval);
      if (office3d && office3d.stopAnimating) {
        office3d.stopAnimating();
      }
    };
  }, [users]);

  if (error) {
    return (
      <div className={`relative overflow-hidden rounded-2xl border border-border/60 bg-card shadow-sm ${className}`}>
        <div className="flex items-center justify-center h-[280px] text-muted-foreground">
          {error}
        </div>
      </div>
    );
  }

  return (
    <div
      ref={mountRef}
      className={`relative overflow-hidden rounded-2xl border border-border/60 bg-card shadow-sm ${className}`}
      style={{ height: "280px", width: "100%" }}
    >
      <div id="office-3d-mount" style={{ width: "100%", height: "100%" }} />
    </div>
  );
}
