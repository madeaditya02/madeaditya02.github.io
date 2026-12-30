"use client";

import { motion } from "motion/react";
import {
  fadeHidden,
  fadeVisible,
  SPRING,
  VIEWPORT_ONCE,
  type FadeVariant,
} from "@/components/public/motion-presets";

type FadeInProps = {
  children: React.ReactNode;
  className?: string;
  delay?: number;
  variant?: FadeVariant;
};

export function FadeIn({
  children,
  className,
  delay = 0,
  variant = "left",
}: FadeInProps) {
  return (
    <motion.div
      className={className}
      initial={fadeHidden(variant)}
      whileInView={fadeVisible(variant)}
      viewport={VIEWPORT_ONCE}
      transition={{ ...SPRING, delay }}
    >
      {children}
    </motion.div>
  );
}
