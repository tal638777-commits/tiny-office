import { useApp } from "@/lib/app-context";
import { cn } from "@/lib/utils";
import { Mic, MicOff, Video, VideoOff, Phone, Users, Share2, Settings, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Separator } from "@/components/ui/separator";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { useState } from "react";

export function CallView() {
  const { users, currentUser, callState, toggleMic, toggleVideo, leaveCall, shareScreen } = useApp();
  const [showSettings, setShowSettings] = useState(false);

  const participants = callState.participants || [];

  return (
    <TooltipProvider>
      <div className="flex h-full w-full flex-col">
        <div className="flex h-12 items-center justify-between border-b px-4">
          <h2 className="text-lg font-semibold">Call</h2>
          <div className="flex items-center gap-2">
            <Tooltip>
              <TooltipTrigger asChild>
                <Button variant="ghost" size="icon" onClick={() => setShowSettings(!showSettings)}>
                  <Settings className="h-5 w-5" />
                </Button>
              </TooltipTrigger>
              <TooltipContent side="bottom">Settings</TooltipContent>
            </Tooltip>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button variant="ghost" size="icon" onClick={shareScreen}>
                  <Share2 className="h-5 w-5" />
                </Button>
              </TooltipTrigger>
              <TooltipContent side="bottom">Share Screen</TooltipContent>
            </Tooltip>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button variant="destructive" size="icon" onClick={leaveCall}>
                  <Phone className="h-5 w-5" />
                </Button>
              </TooltipTrigger>
              <TooltipContent side="bottom">Leave Call</TooltipContent>
            </Tooltip>
          </div>
        </div>

        <div className="flex-1 overflow-hidden relative">
          {participants.length === 0 ? (
            <div className="flex h-full items-center justify-center">
              <Card className="w-full max-w-md">
                <CardContent className="flex flex-col items-center gap-4 p-8 text-center">
                  <Users className="h-12 w-12 text-muted-foreground" />
                  <h3 className="text-lg font-semibold">No active call</h3>
                  <p className="text-muted-foreground">Start a call or wait for someone to ring you</p>
                  <Button onClick={() => {}}>Start Call</Button>
                </CardContent>
              </Card>
            </div>
          ) : (
            <div className="grid h-full gap-2 p-4">
              {participants.map((p) => (
                <div key={p.id} className="relative aspect-video bg-muted rounded-lg overflow-hidden">
                  <div className="absolute bottom-2 left-2 right-2 flex justify-between p-2">
                    <div className="flex items-center gap-2 bg-background/80 backdrop-blur rounded-lg px-3 py-1">
                      <Avatar className="h-6 w-6">
                        <AvatarFallback>{p.name?.[0]?.toUpperCase()}</AvatarFallback>
                      </Avatar>
                      <span className="text-sm font-medium">{p.name}</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Button variant="ghost" size="icon" onClick={toggleMic}>
                            {callState.muted ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
                          </Button>
                        </TooltipTrigger>
                        <TooltipContent side="bottom">{callState.muted ? "Unmute" : "Mute"}</TooltipContent>
                      </Tooltip>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Button variant="ghost" size="icon" onClick={toggleVideo}>
                            {callState.videoOff ? <VideoOff className="h-4 w-4" /> : <Video className="h-4 w-4" />}
                          </Button>
                        </TooltipTrigger>
                        <TooltipContent side="bottom">{callState.videoOff ? "Start Video" : "Stop Video"}</TooltipContent>
                      </Tooltip>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </TooltipProvider>
  );
}
