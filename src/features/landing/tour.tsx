"use client";

/* eslint-disable @next/next/no-img-element -- fixed screenshots from /public, already compressed */
import { Lock } from "lucide-react";
import { FadeIn } from "@/components/shared/motion";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Points } from "./sections";
import { TOUR, type TourGroupId, type TourSlide } from "./tour-content";

/** One real screenshot in a browser frame; tall pages scroll inside it. */
function Screen({ slide }: { slide: TourSlide }) {
  return (
    <div className="overflow-hidden rounded-xl border bg-card shadow-sm">
      <div className="flex items-center gap-2 border-b bg-muted/50 px-4 py-2.5">
        <span className="size-2.5 rounded-full bg-border" />
        <span className="size-2.5 rounded-full bg-border" />
        <span className="size-2.5 rounded-full bg-border" />
        <span className="mx-auto flex min-w-0 items-center gap-1.5 rounded-md border bg-background px-3 py-0.5 text-xs text-muted-foreground">
          <Lock className="size-3 shrink-0" />
          <span className="truncate">{slide.address}</span>
        </span>
        <span className="w-10" aria-hidden />
      </div>
      <div className="relative aspect-[16/10] overflow-x-hidden overflow-y-auto bg-background">
        <img
          src={`/screens/${slide.file}-light.webp`}
          width={1440}
          height={slide.height}
          alt={`Screenshot of the ${slide.title} page`}
          loading="lazy"
          decoding="async"
          className="block h-auto w-full dark:hidden"
        />
        <img
          src={`/screens/${slide.file}-dark.webp`}
          width={1440}
          height={slide.height}
          alt={`Screenshot of the ${slide.title} page`}
          loading="lazy"
          decoding="async"
          className="hidden h-auto w-full dark:block"
        />
      </div>
    </div>
  );
}

function TourGroup({ id }: { id: TourGroupId }) {
  const { slides } = TOUR[id];
  return (
    <Tabs defaultValue={slides[0].file} orientation="vertical" className="gap-6 lg:flex-row">
      <TabsList className="h-auto w-full flex-row flex-wrap justify-start bg-transparent p-0 lg:w-64 lg:flex-col lg:items-stretch">
        {slides.map((slide) => (
          <TabsTrigger
            key={slide.file}
            value={slide.file}
            className="h-auto flex-none justify-start gap-2.5 rounded-md border border-transparent px-3 py-2 text-left data-[state=active]:border-border data-[state=active]:bg-card data-[state=active]:shadow-sm"
          >
            <slide.icon className="text-muted-foreground" />
            {slide.title}
          </TabsTrigger>
        ))}
      </TabsList>
      {slides.map((slide) => (
        <TabsContent key={slide.file} value={slide.file} className="min-w-0">
          <FadeIn className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_16rem]">
            <Screen slide={slide} />
            <div className="space-y-3">
              <h4 className="text-lg font-semibold">{slide.title}</h4>
              <p className="text-sm text-muted-foreground">{slide.text}</p>
              <Points items={slide.points} />
            </div>
          </FadeIn>
        </TabsContent>
      ))}
    </Tabs>
  );
}

/**
 * Real screenshots of every page of one app. The reseller landing shows the console and the
 * customer portal, a customer portal's landing only its own.
 */
export function ProductTour({ groups }: { groups: TourGroupId[] }) {
  return (
    <div className="space-y-6">
      {groups.length > 1 ? (
        <Tabs defaultValue={groups[0]} className="gap-6">
          <TabsList className="mx-auto">
            {groups.map((id) => (
              <TabsTrigger key={id} value={id} className="px-4">
                {TOUR[id].label}
              </TabsTrigger>
            ))}
          </TabsList>
          {groups.map((id) => (
            <TabsContent key={id} value={id}>
              <TourGroup id={id} />
            </TabsContent>
          ))}
        </Tabs>
      ) : (
        <TourGroup id={groups[0]} />
      )}
      <p className="text-center text-xs text-muted-foreground">Screens show demo data.</p>
    </div>
  );
}
