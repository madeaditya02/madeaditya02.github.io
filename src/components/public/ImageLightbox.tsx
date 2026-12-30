"use client";

import Image from "next/image";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { LuChevronLeft, LuChevronRight, LuX } from "react-icons/lu";

export type LightboxImage = {
  url: string;
  alt: string;
};

export function ImageLightbox({
  images,
  initialIndex,
  open,
  onClose,
  title,
}: {
  images: LightboxImage[];
  initialIndex: number;
  open: boolean;
  onClose: () => void;
  title?: string;
}) {
  const scrollerRef = useRef<HTMLDivElement>(null);
  const slideRefs = useRef<(HTMLDivElement | null)[]>([]);
  const [activeIndex, setActiveIndex] = useState(initialIndex);
  const showControls = images.length > 1;

  useEffect(() => {
    if (!open) {
      return;
    }

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [open]);

  useLayoutEffect(() => {
    if (!open) {
      return;
    }

    const scroller = scrollerRef.current;
    const safeIndex = Math.min(Math.max(initialIndex, 0), Math.max(images.length - 1, 0));
    setActiveIndex(safeIndex);

    if (!scroller) {
      return;
    }

    scroller.scrollTo({
      left: safeIndex * scroller.clientWidth,
      behavior: "auto",
    });
  }, [open, initialIndex, images.length]);

  useEffect(() => {
    const root = scrollerRef.current;
    if (!open || !root || images.length < 2) {
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((left, right) => right.intersectionRatio - left.intersectionRatio)[0];

        if (!visible) {
          return;
        }

        const index = slideRefs.current.findIndex((slide) => slide === visible.target);
        if (index >= 0) {
          setActiveIndex(index);
        }
      },
      { root, threshold: 0.6 },
    );

    for (const slide of slideRefs.current) {
      if (slide) {
        observer.observe(slide);
      }
    }

    return () => observer.disconnect();
  }, [open, images]);

  function scrollBySlide(direction: -1 | 1) {
    const scroller = scrollerRef.current;
    if (!scroller) {
      return;
    }

    scroller.scrollBy({
      left: direction * scroller.clientWidth,
      behavior: "smooth",
    });
  }

  function goToSlide(index: number) {
    const scroller = scrollerRef.current;
    if (!scroller) {
      return;
    }

    scroller.scrollTo({
      left: index * scroller.clientWidth,
      behavior: "smooth",
    });
  }

  useEffect(() => {
    if (!open) {
      return;
    }

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        onClose();
        return;
      }

      if (event.key === "ArrowLeft") {
        event.preventDefault();
        scrollBySlide(-1);
        return;
      }

      if (event.key === "ArrowRight") {
        event.preventDefault();
        scrollBySlide(1);
      }
    }

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose, images.length]);

  if (!open || images.length === 0) {
    return null;
  }

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col bg-black/85"
      role="dialog"
      aria-modal="true"
      aria-label={title ? `${title} photos` : "Photo gallery"}
      onClick={onClose}
    >
      <div className="flex items-start justify-between gap-3 px-4 py-3 text-white sm:px-6">
        <div className="min-w-0">
          {title ? <p className="truncate text-sm font-medium sm:text-base">{title}</p> : null}
          <p className="text-sm text-white/80">
            {activeIndex + 1} / {images.length}
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="flex size-9 shrink-0 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20"
          aria-label="Close gallery"
        >
          <LuX className="size-5" aria-hidden="true" />
        </button>
      </div>

      <div className="relative flex min-h-0 w-full min-w-0 flex-1 items-center overflow-hidden px-10 sm:px-16">
        <div
          ref={scrollerRef}
          className="scrollbar-hidden flex h-full w-full snap-x snap-mandatory overflow-x-auto scroll-smooth"
        >
          {images.map((image, index) => (
            <div
              key={`${image.url}-${index}`}
              ref={(node) => {
                slideRefs.current[index] = node;
              }}
              className="flex h-full w-full shrink-0 snap-center items-center justify-center"
              onClick={onClose}
            >
              <div
                className="relative h-[85vh] w-full"
                onClick={(event) => event.stopPropagation()}
              >
                <Image
                  src={image.url}
                  alt={image.alt}
                  fill
                  sizes="100vw"
                  className="object-contain"
                />
              </div>
            </div>
          ))}
        </div>

        {showControls && activeIndex > 0 ? (
          <button
            type="button"
            onClick={(event) => {
              event.stopPropagation();
              scrollBySlide(-1);
            }}
            className="absolute top-1/2 left-1 z-10 flex size-8 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-heading shadow-sm hover:bg-white sm:left-3 sm:size-10"
            aria-label="Previous image"
          >
            <LuChevronLeft className="size-4 sm:size-5" aria-hidden="true" />
          </button>
        ) : null}

        {showControls && activeIndex < images.length - 1 ? (
          <button
            type="button"
            onClick={(event) => {
              event.stopPropagation();
              scrollBySlide(1);
            }}
            className="absolute top-1/2 right-1 z-10 flex size-8 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-heading shadow-sm hover:bg-white sm:right-3 sm:size-10"
            aria-label="Next image"
          >
            <LuChevronRight className="size-4 sm:size-5" aria-hidden="true" />
          </button>
        ) : null}
      </div>

      {showControls ? (
        <div
          className="flex items-center justify-center gap-2 px-4 py-4"
          onClick={(event) => event.stopPropagation()}
        >
          {images.map((image, index) => {
            const active = index === activeIndex;

            return (
              <button
                key={`${image.url}-dot-${index}`}
                type="button"
                onClick={() => goToSlide(index)}
                className={`size-2.5 rounded-full ${
                  active ? "bg-white" : "bg-white/40 hover:bg-white/70"
                }`}
                aria-label={`Go to image ${index + 1}`}
                aria-current={active ? "true" : undefined}
              />
            );
          })}
        </div>
      ) : (
        <div className="h-4" />
      )}
    </div>
  );
}
