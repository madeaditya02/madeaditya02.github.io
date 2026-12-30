"use client";

import { motion } from "motion/react";
import {
  fadeHidden,
  fadeVisible,
  SPRING,
  VIEWPORT_ONCE,
  type FadeVariant,
} from "@/components/public/motion-presets";

type ExperienceGalleryPhotoProps = {
  children: React.ReactNode;
  className?: string;
  rotateClassName?: string;
  delay?: number;
  variant?: Extract<FadeVariant, "left" | "right">;
};

export function ExperienceGalleryPhoto({
  children,
  className,
  rotateClassName,
  delay = 0,
  variant = "left",
}: ExperienceGalleryPhotoProps) {
  return (
    <motion.div
      className={className}
      initial={fadeHidden(variant)}
      whileInView={fadeVisible(variant)}
      viewport={VIEWPORT_ONCE}
      whileHover={{ y: -60 }}
      transition={{ ...SPRING, delay }}
    >
      <div className={`relative h-full w-full overflow-hidden rounded-2xl ${rotateClassName ?? ""}`}>
        {children}
      </div>
    </motion.div>
  );
}
