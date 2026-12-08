import { Toaster as Sonner } from "sonner";
import { cn } from "@/lib/utils";

const Toaster = () => (
  <Sonner
    theme="system"
    className={cn("toaster group", "group-data-[sonner-toast]:bg-background group-data-[sonner-toast]:border-border group-data-[sonner-toast]:text-foreground")}
    toastOptions={
      classNames: {
        toast: "group bg-background border-border text-foreground",
        description: "text-muted-foreground",
        actionButton: "bg-primary text-primary-foreground",
        cancelButton: "bg-muted text-muted-foreground",
      },
    }
  />
);
export { Toaster };
