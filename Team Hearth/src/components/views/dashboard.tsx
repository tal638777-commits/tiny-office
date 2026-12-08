import { useApp } from "@/lib/app-context";
import { cn } from "@/lib/utils";
import { Users, Monitor, MessageSquare, Calendar, CheckSquare, FolderKanban } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { MoreHorizontal } from "lucide-react";

const QUICK_STATS = [
  { label: "Team Online", value: "3/5", icon: Users, color: "text-green-400" },
  { label: "Active Calls", value: "1", icon: Monitor, color: "text-blue-400" },
  { label: "Messages Today", value: "42", icon: MessageSquare, color: "text-purple-400" },
  { label: "Tasks Pending", value: "7", icon: CheckSquare, color: "text-orange-400" },
];

export function DashboardView() {
  const { users, currentUser, setActiveView, activeView } = useApp();
  const onlineUsers = users.filter((u) => u.status === "online" && u.id !== currentUser?.id);

  return (
    <div className="flex h-full w-full flex-col gap-4 p-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Dashboard</h1>
          <p className="text-muted-foreground">Welcome back, {currentUser?.username}</p>
        </div>
        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button variant="outline" size="icon"><MoreHorizontal className="h-4 w-4" /></Button>
            </TooltipTrigger>
            <TooltipContent side="bottom">More options</TooltipContent>
          </Tooltip>
        </TooltipProvider>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {QUICK_STATS.map((stat) => (
          <Card key={stat.label}>
            <CardContent className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className={cn("flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10", stat.color)}>
                  <stat.icon className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">{stat.label}</p>
                  <p className="text-2xl font-bold">{stat.value}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold">Team Members</h2>
              <Badge variant="secondary">{users.length} total</Badge>
            </div>
            <ScrollArea className="max-h-64">
              <div className="space-y-2">
                {users.map((user) => (
                  <div key={user.id} className="flex items-center gap-3">
                    <Avatar className="h-8 w-8">
                      <AvatarImage src={user.avatar || ""} alt={user.username} />
                      <AvatarFallback>{user.username?.[0]?.toUpperCase()}</AvatarFallback>
                    </Avatar>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">{user.username}</p>
                      <p className="text-xs text-muted-foreground">{user.designation || "Member"}</p>
                    </div>
                    <Badge variant={user.status === "online" ? "default" : "secondary"}>
                      {user.status === "online" ? "Online" : "Offline"}
                    </Badge>
                  </div>
                ))}
              </div>
            </ScrollArea>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="space-y-4">
            <h2 className="text-lg font-semibold">Quick Actions</h2>
            <div className="grid gap-2 sm:grid-cols-2">
              <Button variant="outline" className="h-20 flex-col gap-2" onClick={() => setActiveView("call")}>
                <Monitor className="h-6 w-6" />
                <span>Start Call</span>
              </Button>
              <Button variant="outline" className="h-20 flex-col gap-2" onClick={() => setActiveView("whiteboard")}>
                <MessageSquare className="h-6 w-6" />
                <span>Whiteboard</span>
              </Button>
              <Button variant="outline" className="h-20 flex-col gap-2" onClick={() => setActiveView("tasks")}>
                <CheckSquare className="h-6 w-6" />
                <span>Tasks</span>
              </Button>
              <Button variant="outline" className="h-20 flex-col gap-2" onClick={() => setActiveView("calendar")}>
                <Calendar className="h-6 w-6" />
                <span>Calendar</span>
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
