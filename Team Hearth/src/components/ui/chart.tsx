import * as React from "react";
import { cn } from "@/lib/utils";
import { ResponsiveContainer } from "recharts";

interface ChartContainerProps extends React.HTMLAttributes<HTMLDivElement> {
  config?: Record<string, { color?: string; icon?: React.ReactNode }};
}

const ChartContainer = React.forwardRef<HTMLDivElement, ChartContainerProps>(
  ({ className, children, config, ...props }, ref) => (
    <div ref={ref} className={cn("w-full h-full [&_.recharts-cartesian-axis-tick_text]:fill-muted-foreground [&_.recharts-cartesian-grid_line[stroke='#ccc']]:stroke-border/50 [&_.recharts-curve[stroke='#ccc']]:stroke-border [&_.recharts-dot[stroke='#ccc']]:stroke-transparent [&_.recharts-layer]:outline-none [&_.recharts-polar-grid_[stroke='#ccc']]:stroke-border/50 [&_.recharts-radial-bar-background-sector[fill='#ccc']]:fill-muted [&_.recharts-rectangle[stroke='#ccc']]:stroke-transparent [&_.recharts-reference-line_[stroke='#ccc']]:stroke-border [&_.recharts-sector[stroke='#ccc']]:stroke-transparent [&_.recharts-sector[stroke='#ccc']]:stroke-transparent [&_.recharts-surface]:outline-none", className)} {...props}>
      {React.Children.map(children, (child) =>
        React.isValidElement(child) && (config || child.props.config)
          ? React.cloneElement(child, { config: { ...config, ...child.props.config } })
          : child
      )}
    </div>
  )
);
ChartContainer.displayName = "ChartContainer";

const ChartTooltip = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(({ className, ...props }, ref) => (
  <div ref={ref} className={cn("grid gap-1 rounded-md border bg-background p-3 shadow-md", className)} {...props} />
));
ChartTooltip.displayName = "ChartTooltip";

const ChartTooltipContent = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(({ className, ...props }, ref) => (
  <div ref={ref} className={cn("grid gap-1", className)} {...props} />
));
ChartTooltipContent.displayName = "ChartTooltipContent";

const ChartLegend = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(({ className, ...props }, ref) => (
  <div ref={ref} className={cn("flex flex-wrap items-center gap-4", className)} {...props} />
));
ChartLegend.displayName = "ChartLegend";

const ChartLegendItem = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(({ className, ...props }, ref) => (
  <div ref={ref} className={cn("flex items-center gap-1.5", className)} {...props} />
));
ChartLegendItem.displayName = "ChartLegendItem";

export { ChartContainer, ChartTooltip, ChartTooltipContent, ChartLegend, ChartLegendItem };
