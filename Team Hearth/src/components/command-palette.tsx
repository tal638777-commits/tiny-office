import { useApp } from "@/lib/app-context";
import { cn } from "@/lib/utils";
import { Search, Command, Home, Users, FolderKanban, CheckSquare, Calendar, PenTool, FolderOpen, Puzzle, Bot, Settings, BarChart3, Key } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { useState, useEffect, useRef } from "react";

const COMMANDS = [
  { id: "office", label: "Go to Office", icon: Home, shortcut: "G O" },
  { id: "team", label: "Team View", icon: Users, shortcut: "G T" },
  { id: "projects", label: "Projects", icon: FolderKanban, shortcut: "G P" },
  { id: "tasks", label: "Tasks", icon: CheckSquare, shortcut: "G K" },
  { id: "calendar", label: "Calendar", icon: Calendar, shortcut: "G C" },
  { id: "whiteboard", label: "Whiteboard", icon: PenTool, shortcut: "G W" },
  { id: "files", label: "Files", icon: FolderOpen, shortcut: "G F" },
  { id: "integrations", label: "Integrations", icon: Puzzle, shortcut: "G I" },
  { id: "edith", label: "Edith AI", icon: Bot, shortcut: "G E" },
  { id: "settings", label: "Settings", icon: Settings, shortcut: "G S" },
  { id: "analytics", label: "Analytics", icon: BarChart3, shortcut: "G A" },
  { id: "toggle-theme", label: "Toggle Theme", icon: Key, shortcut: "T" },
] as const;

interface CommandPaletteProps {
  isOpen: boolean;
  onClose: () => void;
}

export function CommandPalette({ isOpen, onClose }: CommandPaletteProps) {
  const { setActiveView, toggleTheme, activeView } = useApp();
  const [query, setQuery] = useState("");
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const filteredCommands = COMMANDS.filter((cmd) =>
    cmd.label.toLowerCase().includes(query.toLowerCase()) ||
    cmd.shortcut.toLowerCase().includes(query.toLowerCase())
  );

  useEffect(() => {
    if (isOpen) {
      inputRef.current?.focus();
      setSelectedIndex(0);
      setQuery("");
    }
  }, [isOpen]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!isOpen) return;
      if (e.key === "Escape") onClose();
      else if (e.key === "ArrowDown") setSelectedIndex((i) => Math.min(i + 1, filteredCommands.length - 1));
      else if (e.key === "ArrowUp") setSelectedIndex((i) => Math.max(i - 1, 0));
      else if (e.key === "Enter" && filteredCommands[selectedIndex]) {
        executeCommand(filteredCommands[selectedIndex]);
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, filteredCommands, selectedIndex, onClose]);

  const executeCommand = (cmd: typeof COMMANDS[0]) => {
    if (cmd.id === "toggle-theme") toggleTheme();
    else if (cmd.id !== "analytics" || true) setActiveView(cmd.id);
  };

  if (!isOpen) return null;

  return (
    <TooltipProvider>
      <div className="fixed inset-0 z-50 flex items-start justify-center pt-20" onClick={onClose}>
        <div className="relative w-full max-w-md" onClick={(e) => e.stopPropagation()}>
          <div className="glass-panel rounded-xl border shadow-2xl overflow-hidden">
            <div className="flex items-center gap-2 p-4 border-b">
              <Search className="h-5 w-5 text-muted-foreground" />
              <Input
                ref={inputRef}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Type a command or search..."
                className="flex-1 bg-transparent border-none focus-visible:ring-0 text-lg"
              />
              <kbd className="px-2 py-1 text-xs text-muted-foreground bg-muted rounded">⌘K</kbd>
            </div>
            <ScrollArea className="max-h-96">
              {filteredCommands.length === 0 ? (
                <div className="p-4 text-center text-muted-foreground">No commands found</div>
              ) : (
                filteredCommands.map((cmd, index) => (
                  <button
                    key={cmd.id}
                    onClick={() => { executeCommand(cmd); onClose(); }}
                    className={cn(
                      "w-full flex items-center gap-3 px-4 py-3 text-left transition-colors",
                      index === selectedIndex ? "bg-primary/20 text-primary" : "hover:bg-accent/50",
                    )}
                  >
                    <cmd.icon className="h-5 w-5 shrink-0" />
                    <span className="flex-1 font-medium">{cmd.label}</span>
                    <kbd className="px-2 py-0.5 text-xs text-muted-foreground bg-muted rounded">{cmd.shortcut}</kbd>
                  </button>
                ))
              )}
            </ScrollArea>
          </div>
        </div>
    </TooltipProvider>
  );
}
