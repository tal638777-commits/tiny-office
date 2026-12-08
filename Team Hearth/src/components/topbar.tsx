import { useApp } from "@/lib/app-context";
import { cn } from "@/lib/utils";
import { Menu, X, Bell, Search, MoreHorizontal, Sun, Moon, Monitor, Smartphone } from "lucide-react";
import { useUI } from "@/lib/ui-context";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { Separator } from "@/components/ui/separator";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useState } from "react";

export function Topbar() {
  const { currentUser, adminConfig, toggleTheme, theme } = useApp();
  const { mobileNavOpen, setMobileNavOpen } = useUI();
  const [searchQuery, setSearchQuery] = useState("");

  return (
    <TooltipProvider>
      <header className="flex h-14 items-center justify-between px-4 glass-panel border-b">
        <div className="flex items-center gap-4">
          <Button
            variant="ghost"
            size="icon"
            className="md:hidden"
            onClick={() => setMobileNavOpen(true)}
          >
            <Menu className="h-5 w-5" />
          </Button>
          <div className="relative hidden sm:block">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input
              type="text"
              placeholder="Search... (Cmd+K)"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="h-8 w-64 pl-10 pr-4 rounded-md bg-background/50 border border-border/50 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:border-transparent"
            />
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Tooltip>
            <TooltipTrigger asChild>
              <Button variant="ghost" size="icon" onClick={() => toggleTheme()}>{
                theme === "dark" ? <Moon className="h-5 w-5" /> : <Sun className="h-5 w-5" />
              }</Button>
            </TooltipTrigger>
            <TooltipContent side="bottom">{theme === "dark" ? "Light mode" : "Dark mode"}</TooltipContent>
          </Tooltip>

          <Tooltip>
            <TooltipTrigger asChild>
              <Button variant="ghost" size="icon"><Monitor className="h-5 w-5" /></Button>
            </TooltipTrigger>
            <TooltipContent side="bottom">Desktop view</TooltipContent>
          </Tooltip>

          <Tooltip>
            <TooltipTrigger asChild>
              <Button variant="ghost" size="icon"><Smartphone className="h-5 w-5" /></Button>
            </TooltipTrigger>
            <TooltipContent side="bottom">Mobile view</TooltipContent>
          </Tooltip>

          <Tooltip>
            <TooltipTrigger asChild>
              <Button variant="ghost" size="icon"><Bell className="h-5 w-5" /></Button>
            </TooltipTrigger>
            <TooltipContent side="bottom">Notifications</TooltipContent>
          </Tooltip>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" className="relative">
                <Avatar className="h-8 w-8">
                  <AvatarImage src={currentUser?.avatar || ""} alt={currentUser?.username} />
                  <AvatarFallback>{currentUser?.username?.[0]?.toUpperCase()}</AvatarFallback>
                </Avatar>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
              <div className="px-2 py-1">
                <p className="text-sm font-medium">{currentUser?.username}</p>
                <p className="text-xs text-muted-foreground truncate">{currentUser?.email}</p>
              </div>
              <Separator />
              <DropdownMenuItem onClick={() => {}}>Profile</DropdownMenuItem>
              <DropdownMenuItem onClick={() => {}}>Settings</DropdownMenuItem>
              {currentUser?.isAdmin && adminConfig && (
                <DropdownMenuItem onClick={() => {}}>Admin Panel</DropdownMenuItem>
              )}
              <Separator />
              <DropdownMenuItem className="text-red-400" onClick={() => {}}>Sign Out</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </header>
    </TooltipProvider>
  );
}
