import { useApp } from "@/lib/app-context";
import { cn } from "@/lib/utils";
import { Phone, Video, X, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";

interface IncomingCallProps {
  onClose: () => void;
}

export function IncomingCall({ onClose }: IncomingCallProps) {
  const { currentUser } = useApp();
  const caller = { name: "Arjun", avatar: "", callType: "video" };

  return (
    <TooltipProvider>
      <div className="fixed bottom-4 right-4 z-50 animate-in slide-in-from-bottom-4">
        <Card className="w-80">
          <CardContent className="p-4">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/20">
                  <Video className="h-6 w-6 text-primary" />
                </div>
                <div>
                  <p className="font-semibold">Incoming call</p>
                  <p className="text-sm text-muted-foreground">{caller.name} is calling</p>
                </div>
              </div>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button variant="ghost" size="icon" onClick={onClose}><X className="h-4 w-4" /></Button>
                </TooltipTrigger>
                <TooltipContent side="bottom">Dismiss</TooltipContent>
              </Tooltip>
            </div>
            <div className="flex gap-2">
              <Button variant="destructive" className="flex-1" onClick={onClose}>
                <Phone className="h-4 w-4 mr-2" />
                Decline
              </Button>
              <Button className="flex-1" onClick={() => {}}>
                <Check className="h-4 w-4 mr-2" />
                Accept
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </TooltipProvider>
  );
}
