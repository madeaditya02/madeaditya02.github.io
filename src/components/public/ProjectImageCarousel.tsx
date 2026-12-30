"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { LuChevronLeft, LuChevronRight } from "react-icons/lu";

type CarouselImage = {
  id: string;
  url: string;
};

export function ProjectImageCarousel({
  images,
  title,
}: {
  images: CarouselImage[];
  title: string;
}) {
  const scrollerRef = useRef<HTMLDivElement>(null);
  const slideRefs = useRef<(HTMLDivElement | null)[]>([]);
  const [activeIndex, setActiveIndex] = useState(0);
  const showControls = images.length > 1;

  useEffect(() => {
    const root = scrollerRef.current;
    if (!root || images.length < 2) {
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
  }, [images]);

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

  if (images.length === 0) {
    return (
      <div className="aspect-video w-full rounded bg-background-tertiary" />
    );
  }

  if (images.length === 1) {
    return (
      <div className="relative aspect-video w-full overflow-hidden rounded">
        <Image
          src={images[0].url}
          alt={`${title} cover`}
          fill
          sizes="(min-width: 1024px) 80vw, 100vw"
          priority
          className="object-cover"
        />
      </div>
    );
  }

  return (
    <div className="flex w-full min-w-0 flex-col gap-3">
      <div className="relative w-full min-w-0 overflow-hidden rounded">
        <div
          ref={scrollerRef}
          className="scrollbar-hidden flex w-full snap-x snap-mandatory overflow-x-auto scroll-smooth"
        >
          {images.map((image, index) => (
            <div
              key={image.id}
              ref={(node) => {
                slideRefs.current[index] = node;
              }}
              className="relative aspect-video w-full shrink-0 snap-center"
            >
              <Image
                src={image.url}
                alt={`${title} image ${index + 1}`}
                fill
                sizes="(min-width: 1024px) 80vw, 100vw"
                priority={index === 0}
                loading={index === 0 ? "eager" : "lazy"}
                className="rounded-lg object-cover"
              />
            </div>
          ))}
        </div>

        {activeIndex > 0 ? (
          <button
            type="button"
            onClick={() => scrollBySlide(-1)}
            className="absolute top-1/2 left-3 z-10 flex size-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-heading shadow-sm hover:bg-white"
            aria-label="Previous image"
          >
            <LuChevronLeft className="size-5" aria-hidden="true" />
          </button>
        ) : null}

        {activeIndex < images.length - 1 ? (
          <button
            type="button"
            onClick={() => scrollBySlide(1)}
            className="absolute top-1/2 right-3 z-10 flex size-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-heading shadow-sm hover:bg-white"
            aria-label="Next image"
          >
            <LuChevronRight className="size-5" aria-hidden="true" />
          </button>
        ) : null}
      </div>

      {showControls ? (
        <div className="flex items-center justify-center gap-2">
          {images.map((image, index) => {
            const active = index === activeIndex;

            return (
              <button
                key={image.id}
                type="button"
                onClick={() => goToSlide(index)}
                className={`size-2.5 rounded-full ${
                  active ? "bg-primary" : "bg-border hover:bg-border-strong"
                }`}
                aria-label={`Go to image ${index + 1}`}
                aria-current={active ? "true" : undefined}
              />
            );
          })}
        </div>
      ) : null}
    </div>
  );
}
