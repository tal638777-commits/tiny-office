import { useApp } from "@/lib/app-context";
import { cn } from "@/lib/utils";
import { Send, Paperclip, MoreHorizontal, Smile, Mic, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Separator } from "@/components/ui/separator";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { useState, useRef, useEffect } from "react";

interface Message {
  id: string;
  senderId: string;
  senderName: string;
  content: string;
  timestamp: Date;
  isOwn: boolean;
}

export function ChatView() {
  const { users, currentUser, messages, sendMessage, activeChannel } = useApp();
  const [input, setInput] = useState("");
  const [showEmoji, setShowEmoji] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const scrollAreaRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSend = () => {
    if (!input.trim()) return;
    sendMessage(input, activeChannel);
    setInput("");
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <TooltipProvider>
      <div className="flex h-full w-full flex-col">
        <div className="flex h-12 items-center justify-between border-b px-4">
          <h2 className="text-lg font-semibold">Chat</h2>
          <div className="flex items-center gap-2">
            <Tooltip>
              <TooltipTrigger asChild>
                <Button variant="ghost" size="icon"><Smile className="h-5 w-5" /></Button>
              </TooltipTrigger>
              <TooltipContent side="bottom">Emojis</TooltipContent>
            </Tooltip>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button variant="ghost" size="icon"><Paperclip className="h-5 w-5" /></Button>
              </TooltipTrigger>
              <TooltipContent side="bottom">Attach file</TooltipContent>
            </Tooltip>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button variant="ghost" size="icon"><Mic className="h-5 w-5" /></Button>
              </TooltipTrigger>
              <TooltipContent side="bottom">Voice message</TooltipContent>
            </Tooltip>
          </div>
        </div>

        <div className="flex-1 overflow-hidden">
          <ScrollArea className="h-full" ref={scrollAreaRef}>
            <div className="p-4 space-y-4">
              {messages.map((msg: Message) => (
                <div
                  key={msg.id}
                  className={cn(
                    "flex gap-3 max-w-[70%]",
                    msg.isOwn ? "ml-auto flex-row-reverse" : ""
                  )}
                >
                  {!msg.isOwn && (
                    <Avatar className="h-8 w-8 shrink-0">
                      <AvatarFallback>{msg.senderName?.[0]?.toUpperCase()}</AvatarFallback>
                    </Avatar>
                  )}
                  <div className={cn("flex flex-col gap-1", msg.isOwn ? "items-end" : "items-start")}>
                    {!msg.isOwn && <p className="text-xs text-muted-foreground">{msg.senderName}</p>}
                    <div
                      className={cn(
                        "rounded-2xl px-4 py-2 text-sm",
                        msg.isOwn
                          ? "bg-primary text-primary-foreground rounded-tr-none"
                          : "bg-muted rounded-tl-none"
                      )}
                    >
                      {msg.content}
                    </div>
                    <p className={cn("text-xs text-muted-foreground", msg.isOwn ? "text-right" : "")}>
                      {msg.timestamp.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                    </p>
                  </div>
                </div>
              ))}
              <div ref={messagesEndRef} />
            </div>
          </ScrollArea>
        </div>

        <div className="border-t p-4">
          <div className="flex items-center gap-2">
            <Input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Type a message..."
              className="flex-1"
              disabled={!currentUser}
            />
            <Button onClick={handleSend} disabled={!input.trim() || !currentUser}>
              <Send className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </div>
    </TooltipProvider>
  );
}
