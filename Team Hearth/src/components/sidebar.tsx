import { useApp } from "@/lib/app-context";
import { cn } from "@/lib/utils";
import { LayoutDashboard, FolderKanban, CheckSquare, Calendar, PenTool, FolderOpen, Puzzle, Bot, Settings, BarChart3, LogOut, User, ChevronLeft, ChevronRight } from "lucide-react";
import { useUI } from "@/lib/ui-context";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { MoreHorizontal } from "lucide-react";

const NAV_ITEMS = [
  { view: "office", label: "Office", icon: LayoutDashboard },
  { view: "projects", label: "Projects", icon: FolderKanban },
  { view: "tasks", label: "Tasks", icon: CheckSquare },
  { view: "calendar", label: "Calendar", icon: Calendar },
  { view: "whiteboard", label: "Whiteboard", icon: PenTool },
  { view: "files", label: "Files", icon: FolderOpen },
  { view: "integrations", label: "Integrations", icon: Puzzle },
  { view: "edith", label: "Edith AI", icon: Bot },
  { view: "settings", label: "Settings", icon: Settings, admin: true },
  { view: "analytics", label: "Analytics", icon: BarChart3, admin: true },
] as const;

export function Sidebar() {
  const { activeView, setActiveView, currentUser, adminConfig, logout } = useApp();
  const { sidebarPosition, setSidebarPosition, mobileNavOpen, setMobileNavOpen } = useUI();
  const isRight = sidebarPosition === "right";

  return (
    <TooltipProvider>
      <aside
        className={cn(
          "flex h-full w-72 flex-col glass-panel border-r transition-all duration-300",
          isRight ? "md:order-2" : "md:order-1",
        )}
      >
        <div className="flex h-16 items-center justify-between px-4 border-b">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/20">
              <LayoutDashboard className="h-5 w-5 text-primary" />
            </div>
            <div>
              <h3 className="font-semibold text-foreground">Team HQ</h3>
              <p className="text-xs text-muted-foreground">Private Workspace</p>
            </div>
          </div>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8"
                onClick={() => setSidebarPosition(isRight ? "left" : "right")}
              >
                {isRight ? <ChevronLeft className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
              </Button>
            </TooltipTrigger>
            <TooltipContent side={isRight ? "left" : "right"}>Toggle sidebar</TooltipContent>
          </Tooltip>
        </div>

        <nav className="flex-1 overflow-y-auto px-2 py-2 space-y-1">
          <ScrollArea className="h-full">
            {NAV_ITEMS.map((item) => {
              if (item.admin && !currentUser?.isAdmin) return null;
              const isActive = activeView === item.view;
              return (
                <Tooltip key={item.view}>
                  <TooltipTrigger asChild>
                    <Button
                      variant={isActive ? "default" : "ghost"}
                      className={cn(
                        "w-full justify-start gap-3 text-sm",
                        isActive && "bg-primary/20 text-primary",
                      )}
                      onClick={() => {
                        setActiveView(item.view);
                        setMobileNavOpen(false);
                      }}
                    >
                      <item.icon className="h-5 w-5 shrink-0" />
                      <span className="truncate">{item.label}</span>
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent side={isRight ? "left" : "right"}>{item.label}</TooltipContent>
                </Tooltip>
              );
            })}
          </ScrollArea>
        </nav>

        <div className="border-t p-3 space-y-2">
          <div className="flex items-center gap-3 px-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/20">
              <User className="h-4 w-4 text-primary" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium truncate">{currentUser?.username}</p>
              <p className="text-xs text-muted-foreground truncate">{currentUser?.email}</p>
            </div>
          </div>
          <Button
            variant="outline"
            className="w-full justify-start gap-2 text-red-400 border-red-400/30 hover:bg-red-400/10"
            onClick={logout}
          >
            <LogOut className="h-4 w-4" />
            <span>Sign Out</span>
          </Button>
        </div>
      </aside>
    </TooltipProvider>
  );
}
