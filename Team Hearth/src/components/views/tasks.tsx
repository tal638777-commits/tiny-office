import { useApp } from "@/lib/app-context";
import { cn } from "@/lib/utils";
import { Plus, Search, Filter, MoreHorizontal, CheckSquare, Flag, Calendar, User, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { useState } from "react";

const COLUMNS = [
  { id: "todo", label: "To Do" },
  { id: "in_progress", label: "In Progress" },
  { id: "review", label: "Review" },
  { id: "done", label: "Done" },
] as const;

export function TasksView() {
  const { tasks, createTask, updateTask, deleteTask, users } = useApp();
  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");

  const filteredTasks = tasks.filter((t) => {
    if (filter !== "all" && t.status !== filter) return false;
    if (search && !t.title.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  const tasksByColumn = COLUMNS.reduce((acc, col) => {
    acc[col.id] = filteredTasks.filter((t) => t.status === col.id);
    return acc;
  }, {} as Record<string, typeof tasks>);

  return (
    <TooltipProvider>
      <div className="flex h-full w-full flex-col">
        <div className="flex h-12 items-center justify-between border-b px-4">
          <div className="flex items-center gap-4">
            <h2 className="text-lg font-semibold">Tasks</h2>
            <div className="flex items-center gap-2">
              <Input
                placeholder="Search tasks..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-64"
              />
              <select value={filter} onChange={(e) => setFilter(e.target.value)} className="h-8 px-2 text-sm border rounded-md bg-background">
                <option value="all">All</option>
                <option value="todo">To Do</option>
                <option value="in_progress">In Progress</option>
                <option value="review">Review</option>
                <option value="done">Done</option>
              </select>
            </div>
          </div>
          <Button onClick={() => {}}><Plus className="h-4 w-4" /><span>New Task</span></Button>
        </div>

        <div className="flex-1 overflow-x-auto p-4">
          <div className="flex h-full min-w-max gap-4">
            {COLUMNS.map((col) => (
              <div key={col.id} className="flex h-full w-72 flex-col bg-muted/30 rounded-lg">
                <div className="flex h-10 items-center justify-between border-b px-3">
                  <h3 className="font-semibold">{col.label}</h3>
                  <Badge variant="secondary">{tasksByColumn[col.id]?.length || 0}</Badge>
                </div>
                <ScrollArea className="flex-1 p-2">
                  <div className="space-y-2 min-h-[200px]">
                    {tasksByColumn[col.id]?.map((task) => (
                      <Card key={task.id} className="cursor-pointer hover:shadow-md transition-shadow">
                        <CardContent className="p-3 space-y-2">
                          <div className="flex items-start justify-between gap-2">
                            <h4 className="font-medium text-sm">{task.title}</h4>
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <Button variant="ghost" size="icon" className="h-6 w-6"><MoreHorizontal className="h-3 w-3" /></Button>
                              </TooltipTrigger>
                              <TooltipContent side="left">Options</TooltipContent>
                            </Tooltip>
                          </div>
                          {task.description && <p className="text-xs text-muted-foreground line-clamp-2">{task.description}</p>}
                          <div className="flex items-center gap-2 text-xs text-muted-foreground">
                            {task.priority && <Badge variant="outline">{task.priority}</Badge>}
                            {task.dueDate && <span className="flex items-center gap-1"><Calendar className="h-3 w-3" />{task.dueDate}</span>}
                            {task.assignee && <span className="flex items-center gap-1"><User className="h-3 w-3" />{task.assignee}</span>}
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                </ScrollArea>
              </div>
            ))}
          </div>
        </div>
      </div>
    </TooltipProvider>
  );
}
