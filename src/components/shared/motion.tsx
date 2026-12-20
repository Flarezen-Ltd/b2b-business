"use client";

import { motion, stagger, type HTMLMotionProps, type Variants } from "motion/react";

const EASE = [0.22, 1, 0.36, 1] as const;
const HIDDEN = { opacity: 0, scale: 0.98, filter: "blur(6px)" };
const SHOWN = { opacity: 1, scale: 1, filter: "blur(0px)" };

export const item: Variants = {
  hidden: HIDDEN,
  show: { ...SHOWN, transition: { duration: 0.4, ease: EASE } },
};

export const group: Variants = {
  hidden: {},
  show: { transition: { delayChildren: stagger(0.06) } },
};

/** Fades in from a soft blur when it mounts. */
export function FadeIn({ delay = 0, ...props }: HTMLMotionProps<"div"> & { delay?: number }) {
  return <motion.div initial={HIDDEN} animate={SHOWN} transition={{ duration: 0.4, ease: EASE, delay }} {...props} />;
}

/** Children wrapped in `StaggerItem` arrive one after another, on mount or once scrolled into view. */
export function Stagger({ inView, ...props }: HTMLMotionProps<"div"> & { inView?: boolean }) {
  return (
    <motion.div
      variants={group}
      initial="hidden"
      {...(inView ? { whileInView: "show", viewport: { once: true, margin: "-60px" } } : { animate: "show" })}
      {...props}
    />
  );
}

export function StaggerItem(props: HTMLMotionProps<"div">) {
  return <motion.div variants={item} {...props} />;
}

/** Fades in from a soft blur the first time it scrolls into view. */
export function Reveal(props: HTMLMotionProps<"div">) {
  return (
    <motion.div
      initial={HIDDEN}
      whileInView={SHOWN}
      viewport={{ once: true, margin: "-60px" }}
      transition={{ duration: 0.5, ease: EASE }}
      {...props}
    />
  );
}
