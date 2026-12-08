import { useApp } from "@/lib/app-context";
import { cn } from "@/lib/utils";
import { Plus, Search, User, Users, Mail, Phone, Shield, MoreHorizontal, Settings, Trash2, Edit, Crown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useState } from "react";

export function TeamView() {
  const { users, currentUser, inviteUser, removeUser, updateUserRole } = useApp();
  const [search, setSearch] = useState("");

  const filteredUsers = users.filter((u) =>
    u.username.toLowerCase().includes(search.toLowerCase()) ||
    u.email?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <TooltipProvider>
      <div className="flex h-full w-full flex-col">
        <div className="flex h-12 items-center justify-between border-b px-4">
          <div className="flex items-center gap-4">
            <h2 className="text-lg font-semibold">Team</h2>
            <Input
              placeholder="Search members..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-64"
            />
          </div>
          {currentUser?.isAdmin && (
            <Button onClick={() => {}}><Plus className="h-4 w-4" /><span>Invite</span></Button>
          )}
        </div>

        <div className="flex-1 overflow-auto p-4">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {filteredUsers.map((user) => (
              <Card key={user.id}>
                <CardContent className="flex flex-col items-center gap-3 p-4">
                  <Avatar className="h-20 w-20">
                    <AvatarImage src={user.avatar || ""} alt={user.username} />
                    <AvatarFallback className="text-2xl">{user.username?.[0]?.toUpperCase()}</AvatarFallback>
                  </Avatar>
                  <div className="text-center">
                    <h3 className="font-semibold">{user.username}</h3>
                    <p className="text-sm text-muted-foreground">{user.email}</p>
                    <div className="flex items-center justify-center gap-2 mt-2">
                      <Badge variant={user.status === "online" ? "default" : "secondary"}>
                        {user.status === "online" ? "Online" : "Offline"}
                      </Badge>
                      {user.isAdmin && <Crown className="h-3 w-3 text-yellow-400" />}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 w-full">
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Button variant="ghost" size="icon" className="flex-1"><Mail className="h-4 w-4" /><span>Email</span></Button>
                      </TooltipTrigger>
                      <TooltipContent side="bottom">Email</TooltipContent>
                    </Tooltip>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Button variant="ghost" size="icon" className="flex-1"><Phone className="h-4 w-4" /><span>Call</span></Button>
                      </TooltipTrigger>
                      <TooltipContent side="bottom">Call</TooltipContent>
                    </Tooltip>
                    {currentUser?.isAdmin && user.id !== currentUser.id && (
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Button variant="ghost" size="icon" className="flex-1 text-red-400"><Trash2 className="h-4 w-4" /></Button>
                        </TooltipTrigger>
                        <TooltipContent side="bottom">Remove</TooltipContent>
                      </Tooltip>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </div>
    </TooltipProvider>
  );
}
