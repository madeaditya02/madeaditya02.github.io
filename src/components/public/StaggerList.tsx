"use client";

import { motion } from "motion/react";
import {
  fadeHidden,
  fadeVisible,
  SPRING,
  VIEWPORT_ONCE,
  type FadeVariant,
} from "@/components/public/motion-presets";

type StaggerListProps = {
  children: React.ReactNode;
  className?: string;
  stagger?: number;
};

type StaggerItemProps = {
  children: React.ReactNode;
  className?: string;
  variant?: FadeVariant;
};

export function StaggerList({ children, className, stagger = 0.05 }: StaggerListProps) {
  return (
    <motion.div
      className={className}
      initial="hidden"
      whileInView="show"
      viewport={VIEWPORT_ONCE}
      variants={{
        hidden: {},
        show: {
          transition: { staggerChildren: stagger },
        },
      }}
    >
      {children}
    </motion.div>
  );
}

export function StaggerItem({
  children,
  className,
  variant = "scale",
}: StaggerItemProps) {
  return (
    <motion.div
      className={className}
      variants={{
        hidden: fadeHidden(variant),
        show: fadeVisible(variant),
      }}
      transition={SPRING}
    >
      {children}
    </motion.div>
  );
}
