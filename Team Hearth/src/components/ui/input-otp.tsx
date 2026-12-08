import * as React from "react";
import * as InputOTPPrimitive from "input-otp";
import { cn } from "@/lib/utils";

const InputOTP = React.forwardRef<
  React.ElementRef<typeof InputOTPPrimitive.Root>,
  React.ComponentPropsWithoutRef<typeof InputOTPPrimitive.Root>
>(({ className, containerClassName, ...props }, ref) => (
  <InputOTPPrimitive.Root
    ref={ref}
    className={cn("flex items-center gap-2 has-[:disabled]:opacity-50", className)}
    containerClassName={cn("flex items-center gap-2", containerClassName)}
    {...props}
  />
));
InputOTP.displayName = "InputOTP";

const InputOTPGroup = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(({ className, ...props }, ref) => (
  <div ref={ref} className={cn("flex items-center gap-2", className)} {...props} />
));
InputOTPGroup.displayName = "InputOTPGroup";

const InputOTPSlot = React.forwardRef<
  React.ElementRef<typeof InputOTPPrimitive.Slot>,
  React.ComponentPropsWithoutRef<typeof InputOTPPrimitive.Slot>
>(({ className, index, ...props }, ref) => (
  <InputOTPPrimitive.Slot
    ref={ref}
    index={index}
    className={cn(
      "flex h-10 w-10 items-center justify-center border-y border-r border-input text-center text-lg first:rounded-l-md first:border-l last:rounded-r-md last:border-r",
      className
    )}
    {...props}
  />
));
InputOTPSlot.displayName = "InputOTPSlot";

const InputOTPSeparator = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(({ className, ...props }, ref) => (
  <div ref={ref} className={cn("flex items-center justify-center px-2", className)} {...props} />
));
InputOTPSeparator.displayName = "InputOTPSeparator";

export { InputOTP, InputOTPGroup, InputOTPSlot, InputOTPSeparator };
