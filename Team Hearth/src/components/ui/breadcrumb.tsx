import * as React from "react";
import * as BreadcrumbPrimitive from "@radix-ui/react-breadcrumb";
import { ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

const Breadcrumb = BreadcrumbPrimitive.Root;
const BreadcrumbList = BreadcrumbPrimitive.List;
const BreadcrumbItem = BreadcrumbPrimitive.Item;

const BreadcrumbLink = React.forwardRef<
  React.ElementRef<typeof BreadcrumbPrimitive.Link>,
  React.ComponentPropsWithoutRef<typeof BreadcrumbPrimitive.Link>
>(({ className, asChild, ...props }, ref) => (
  <BreadcrumbPrimitive.Link
    ref={ref}
    asChild={asChild}
    className={cn("transition-colors hover:text-foreground", className)}
    {...props}
  />
));
BreadcrumbLink.displayName = BreadcrumbPrimitive.Link.displayName;

const BreadcrumbPage = React.forwardRef<
  React.ElementRef<typeof BreadcrumbPrimitive.Page>,
  React.ComponentPropsWithoutRef<typeof BreadcrumbPrimitive.Page>
>(({ className, ...props }, ref) => (
  <BreadcrumbPrimitive.Page
    ref={ref}
    className={cn("text-foreground", className)}
    {...props}
  />
));
BreadcrumbPage.displayName = BreadcrumbPrimitive.Page.displayName;

const BreadcrumbSeparator = ({ className, ...props }: React.HTMLSpanElement) => (
  <BreadcrumbPrimitive.Separator
    className={cn("flex h-5 w-5 shrink-0 [&>svg]:h-3.5 [&>svg]:w-3.5 text-muted-foreground", className)}
    {...props}
  >
    <ChevronRight />
  </BreadcrumbPrimitive.Separator>
);
BreadcrumbSeparator.displayName = BreadcrumbPrimitive.Separator.displayName;

export {
  Breadcrumb,
  BreadcrumbList,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbPage,
  BreadcrumbSeparator,
};
