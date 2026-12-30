export const VIEWPORT_ONCE = { once: true } as const;

export const SPRING = { type: "spring" as const };

export const FADE_DISTANCE = 40;

export type FadeVariant = "left" | "right" | "down" | "up" | "scale";

export function fadeHidden(variant: FadeVariant) {
  switch (variant) {
    case "left":
      return { opacity: 0, x: -FADE_DISTANCE };
    case "right":
      return { opacity: 0, x: FADE_DISTANCE };
    case "down":
      return { opacity: 0, y: -FADE_DISTANCE };
    case "up":
      return { opacity: 0, y: FADE_DISTANCE };
    case "scale":
      return { scale: 0 };
  }
}

export function fadeVisible(variant: FadeVariant) {
  switch (variant) {
    case "left":
    case "right":
      return { opacity: 1, x: 0 };
    case "down":
    case "up":
      return { opacity: 1, y: 0 };
    case "scale":
      return { scale: 1 };
  }
}
