import { useApp } from "@/lib/app-context";
import { cn } from "@/lib/utils";
import { Plus, Search, FolderKanban, MoreHorizontal, Users, FileText, Calendar, Settings, Trash2, Edit } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { useState } from "react";

export function ProjectsView() {
  const { projects, createProject, updateProject, deleteProject, users } = useApp();
  const [search, setSearch] = useState("");
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");

  const filteredProjects = projects.filter((p) =>
    p.name.toLowerCase().includes(search.toLowerCase()) ||
    p.description?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <TooltipProvider>
      <div className="flex h-full w-full flex-col">
        <div className="flex h-12 items-center justify-between border-b px-4">
          <div className="flex items-center gap-4">
            <h2 className="text-lg font-semibold">Projects</h2>
            <Input
              placeholder="Search projects..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-64"
            />
            <div className="flex items-center gap-1">
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button variant={viewMode === "grid" ? "default" : "outline"} size="icon" onClick={() => setViewMode("grid")}><FolderKanban className="h-4 w-4" /></Button>
                </TooltipTrigger>
                <TooltipContent side="bottom">Grid View</TooltipContent>
              </Tooltip>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button variant={viewMode === "list" ? "default" : "outline"} size="icon" onClick={() => setViewMode("list")}><FileText className="h-4 w-4" /></Button>
                </TooltipTrigger>
                <TooltipContent side="bottom">List View</TooltipContent>
              </Tooltip>
            </div>
          </div>
          <Button onClick={() => {}}><Plus className="h-4 w-4" /><span>New Project</span></Button>
        </div>

        <div className="flex-1 overflow-auto p-4">
          {viewMode === "grid" ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {filteredProjects.map((project) => (
                <Card key={project.id} className="flex flex-col">
                  <CardHeader>
                    <div className="flex items-start justify-between">
                      <CardTitle>{project.name}</CardTitle>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Button variant="ghost" size="icon" className="h-6 w-6"><MoreHorizontal className="h-3 w-3" /></Button>
                        </TooltipTrigger>
                        <TooltipContent side="left">Options</TooltipContent>
                      </Tooltip>
                    </div>
                  </CardHeader>
                  <CardContent className="flex-1 space-y-3">
                    {project.description && <p className="text-sm text-muted-foreground line-clamp-3">{project.description}</p>}
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                      <Badge variant="secondary">{project.status}</Badge>
                      <span>{project.members?.length || 0} members</span>
                    </div>
                    <div className="flex items-center gap-1">
                      {project.members?.slice(0, 3).map((m) => (
                        <div key={m.id} className="h-6 w-6 rounded-full bg-primary/20 flex items-center justify-center text-xs text-primary">{m.name?.[0]}</div>
                      ))}
                      {project.members && project.members.length > 3 && <span className="text-xs text-muted-foreground">+{project.members.length - 3}</span>}
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : (
            <div className="space-y-2">
              {filteredProjects.map((project) => (
                <Card key={project.id}>
                  <CardContent className="flex items-center justify-between p-4">
                    <div className="flex items-center gap-4 flex-1 min-w-0">
                      <FolderKanban className="h-5 w-5 text-muted-foreground" />
                      <div className="min-w-0">
                        <p className="font-medium truncate">{project.name}</p>
                        <p className="text-sm text-muted-foreground truncate">{project.description}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant="secondary">{project.status}</Badge>
                      <span className="text-sm text-muted-foreground">{project.members?.length || 0} members</span>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Button variant="ghost" size="icon"><Edit className="h-4 w-4" /></Button>
                        </TooltipTrigger>
                        <TooltipContent side="left">Edit</TooltipContent>
                      </Tooltip>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Button variant="ghost" size="icon" className="text-red-400"><Trash2 className="h-4 w-4" /></Button>
                        </TooltipTrigger>
                        <TooltipContent side="left">Delete</TooltipContent>
                      </Tooltip>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      </div>
    </TooltipProvider>
  );
}
