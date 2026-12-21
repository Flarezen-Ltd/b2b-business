"use client";

import { motion, stagger, type HTMLMotionProps, type Variants } from "motion/react";

const EASE = [0.22, 1, 0.36, 1] as const;
const HIDDEN = { opacity: 0, y: 14 };
const SHOWN = { opacity: 1, y: 0 };

export const item: Variants = {
  hidden: HIDDEN,
  show: { ...SHOWN, transition: { duration: 0.55, ease: EASE } },
};

export const group: Variants = {
  hidden: {},
  show: { transition: { delayChildren: stagger(0.07) } },
};

/** Rises into place when it mounts. */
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

/** Rises into place the first time it scrolls into view. */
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
