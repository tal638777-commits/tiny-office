import * as React from "react";
import * as CalendarPrimitive from "@radix-ui/react-calendar";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

function Calendar({ className, ...props }: React.ComponentPropsWithoutRef<typeof CalendarPrimitive.Root>) {
  return (
    <CalendarPrimitive.Root
      className={cn("p-3", className)}
      {...props}
    >
      <CalendarPrimitive.Header>
        <CalendarPrimitive.PrevButton>
          <Button variant="outline" size="icon" className="h-8 w-8"><ChevronLeft className="h-4 w-4" /></Button>
        </CalendarPrimitive.PrevButton>
        <CalendarPrimitive.Head />
        <CalendarPrimitive.NextButton>
          <Button variant="outline" size="icon" className="h-8 w-8"><ChevronRight className="h-4 w-4" /></Button>
        </CalendarPrimitive.NextButton>
      </CalendarPrimitive.Header>
      <CalendarPrimitive.Grid />
    </CalendarPrimitive.Root>
  );
}
Calendar.displayName = "Calendar";

export { Calendar };
