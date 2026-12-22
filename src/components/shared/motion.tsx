"use client";

import { motion, stagger, type HTMLMotionProps, type Variants } from "motion/react";

const EASE = [0.22, 1, 0.36, 1] as const;
const HIDDEN = { opacity: 0, y: 14 };
const SHOWN = { opacity: 1, y: 0 };

const item: Variants = {
  hidden: HIDDEN,
  show: { ...SHOWN, transition: { duration: 0.55, ease: EASE } },
};

const group: Variants = {
  hidden: {},
  show: { transition: { delayChildren: stagger(0.07) } },
};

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
