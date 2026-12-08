import * as React from "react";
import * as CarouselPrimitive from "embla-carousel-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { ChevronLeft, ChevronRight } from "lucide-react";

interface CarouselProps extends React.HTMLAttributes<HTMLDivElement> {
  opts?: CarouselPrimitive.Options;
  plugins?: CarouselPrimitive.Plugin[];
  setApi?: (api: CarouselPrimitive.Api) => void;
}

const Carousel = React.forwardRef<HTMLDivElement, CarouselProps>(
  ({ className, orientation = "horizontal", opts, plugins, setApi, children, ...props }, ref) => {
    const [scrollSnaps, setScrollSnaps] = React.useState<number[]>([]);
    const [api, setApiState] = React.useState<CarouselPrimitive.Api>();

    React.useEffect(() => {
      if (!api) return;
      const onInit = (api: CarouselPrimitive.Api) => {
        setScrollSnaps(api.scrollSnapList());
      };
      const onSelect = (api: CarouselPrimitive.Api) => {
        setScrollSnaps(api.scrollSnapList());
      };
      api.on("init", onInit);
      api.on("reInit", onInit);
      api.on("select", onSelect);
      return () => {
        api.off("init", onInit);
        api.off("reInit", onInit);
        api.off("select", onSelect);
      };
    }, [api]);

    React.useEffect(() => {
      if (setApi) setApi(api);
    }, [api, setApi]);

    return (
      <div ref={ref} className={cn("relative", className)} {...props}>
        <div className="overflow-hidden">
          <div className={cn("flex", orientation === "horizontal" ? "flex-row" : "flex-col")}>
            {React.Children.map(children, (child) =>
              React.isValidElement(child)
                ? React.cloneElement(child, {
                    className: cn(
                      "flex-[0_0_auto] min-w-0",
                      orientation === "horizontal" ? "w-full" : "h-full",
                      child.props.className
                    ),
                  })
                : child
            )}
          </div>
        </div>
        {scrollSnaps.length > 1 && (
          <> 
            <Button
              variant="outline"
              size="icon"
              className={cn(
                "absolute left-0 top-1/2 -translate-y-1/2 -translate-x-1/2 rounded-full",
                orientation === "horizontal" && "-left-12",
                orientation === "vertical" && "-top-12 left-1/2 -translate-x-1/2"
              )}
              onClick={() => api?.scrollPrev()}
              disabled={!api?.canScrollPrev()}
            >
              {orientation === "horizontal" ? <ChevronLeft className="h-4 w-4" /> : <ChevronRight className="h-4 w-4 rotate-90" />}
            </Button>
            <Button
              variant="outline"
              size="icon"
              className={cn(
                "absolute right-0 top-1/2 -translate-y-1/2 translate-x-1/2 rounded-full",
                orientation === "horizontal" && "-right-12",
                orientation === "vertical" && "-bottom-12 left-1/2 -translate-x-1/2 rotate-180"
              )}
              onClick={() => api?.scrollNext()}
              disabled={!api?.canScrollNext()}
            >
              {orientation === "horizontal" ? <ChevronRight className="h-4 w-4" /> : <ChevronRight className="h-4 w-4 -rotate-90" />}
            </Button>
          </>
        )}
      </div>
    );
  }
);
Carousel.displayName = "Carousel";

export { Carousel };
