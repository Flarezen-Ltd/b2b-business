import { Check } from "lucide-react";
import { motion } from "motion/react";
import type { ReactNode } from "react";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Card } from "@/components/ui/card";
import { group, item as rise, Reveal } from "@/components/shared/motion";
import { cn } from "@/lib/utils/cn";
import type { Item, LandingContent } from "./content";

const iconBox = "grid size-9 shrink-0 place-items-center rounded-lg border bg-background text-primary";

export function Section({
  id,
  title,
  text,
  className,
  children,
}: {
  id: string;
  title: string;
  text?: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="scroll-mt-20 border-t px-5 py-20 sm:px-8">
      <div className={cn("mx-auto max-w-6xl", className)}>
        <Reveal className="mb-10 max-w-2xl">
          <h2 id={`${id}-title`} className="text-2xl font-semibold tracking-tight sm:text-3xl">
            {title}
          </h2>
          {text && <p className="mt-2 text-muted-foreground">{text}</p>}
        </Reveal>
        {children}
      </div>
    </section>
  );
}

export function ItemGrid({ items, className }: { items: readonly Item[]; className: string }) {
  return (
    <motion.ul
      variants={group}
      initial="hidden"
      whileInView="show"
      viewport={{ once: true, margin: "-60px" }}
      className={cn("grid auto-rows-fr gap-4", className)}
    >
      {items.map((item) => (
        <motion.li key={item.title} variants={rise} whileHover={{ y: -3 }}>
          <Card className="h-full gap-3 p-5 transition-colors hover:border-foreground/20">
            <span className={iconBox}>
              <item.icon className="size-4" />
            </span>
            <h3 className="font-medium">{item.title}</h3>
            <p className="text-sm text-muted-foreground">{item.text}</p>
          </Card>
        </motion.li>
      ))}
    </motion.ul>
  );
}

export function Points({ items }: { items: readonly string[] }) {
  return (
    <ul className="space-y-2 text-sm">
      {items.map((point) => (
        <li key={point} className="flex gap-2.5">
          <Check aria-hidden className="mt-0.5 size-4 shrink-0 text-success" />
          <span>{point}</span>
        </li>
      ))}
    </ul>
  );
}

/** The numbered walkthrough. */
export function Guide({ steps }: { steps: LandingContent["guide"] }) {
  return (
    <motion.ol
      variants={group}
      initial="hidden"
      whileInView="show"
      viewport={{ once: true, margin: "-60px" }}
      className="space-y-4"
    >
      {steps.map((step, i) => (
        <motion.li
          key={step.title}
          variants={rise}
          className="relative flex gap-4 after:absolute after:top-[43px] after:-bottom-[59px] after:left-4 after:w-px after:bg-border last:after:hidden"
        >
          <span className="relative z-10 mt-[27px] grid size-8 shrink-0 place-items-center rounded-full border bg-background text-sm font-medium">
            {i + 1}
          </span>
          <Card className="min-w-0 flex-1 gap-3 p-5">
            <div className="flex items-center gap-3">
              <span className={iconBox}>
                <step.icon className="size-4" />
              </span>
              <div className="min-w-0">
                <h3 className="font-medium">{step.title}</h3>
                <p className="text-sm text-muted-foreground">{step.text}</p>
              </div>
            </div>
            <Points items={step.points} />
          </Card>
        </motion.li>
      ))}
    </motion.ol>
  );
}

export function RoleCards({ roles }: { roles: NonNullable<LandingContent["roles"]> }) {
  return (
    <motion.div
      variants={group}
      initial="hidden"
      whileInView="show"
      viewport={{ once: true, margin: "-60px" }}
      className="grid grid-cols-1 gap-4 md:grid-cols-2"
    >
      {roles.map((role) => (
        <motion.div key={role.title} variants={rise}>
          <Card className="h-full gap-3 p-6">
            <span className={iconBox}>
              <role.icon className="size-4" />
            </span>
            <h3 className="text-lg font-semibold">{role.title}</h3>
            <p className="text-sm text-muted-foreground">{role.text}</p>
            <Points items={role.points} />
          </Card>
        </motion.div>
      ))}
    </motion.div>
  );
}

export function Faq({ items }: { items: LandingContent["faq"] }) {
  return (
    <Reveal>
      <Accordion type="single" collapsible className="rounded-xl border bg-card px-5">
        {items.map((item) => (
          <AccordionItem key={item.q} value={item.q}>
            <AccordionTrigger className="text-base">{item.q}</AccordionTrigger>
            <AccordionContent className="text-muted-foreground">{item.a}</AccordionContent>
          </AccordionItem>
        ))}
      </Accordion>
    </Reveal>
  );
}
