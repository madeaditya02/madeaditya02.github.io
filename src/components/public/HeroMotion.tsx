"use client";

import { motion } from "motion/react";
import { SPRING, VIEWPORT_ONCE } from "@/components/public/motion-presets";

export function WavingHand() {
  return (
    <motion.span
      className="inline-block origin-[70%_100%]"
      animate={{ rotate: [0, 20, -10, 20, -10, 0] }}
      transition={{
        duration: 1.2,
        delay: 0.5,
        repeat: Infinity,
        repeatDelay: 0.5,
        ease: "easeInOut",
      }}
    >
      👋
    </motion.span>
  );
}

export function HeroPhoto({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <motion.div
      className={className}
      initial={{ scale: 0 }}
      whileInView={{ scale: 1 }}
      viewport={VIEWPORT_ONCE}
      transition={SPRING}
    >
      <motion.div
        animate={{ y: [0, -30] }}
        transition={{
          duration: 1.5,
          delay: 0.5,
          repeat: Infinity,
          repeatType: "mirror",
          ease: "easeInOut",
        }}
      >
        {children}
      </motion.div>
    </motion.div>
  );
}
