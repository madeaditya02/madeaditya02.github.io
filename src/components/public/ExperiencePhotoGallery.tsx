"use client";

import Image from "next/image";
import { useState } from "react";
import { ImageLightbox } from "@/components/public/ImageLightbox";

type ExperiencePhoto = {
  id: string;
  url: string;
};

export function ExperiencePhotoGallery({
  photos,
  experienceName,
}: {
  photos: ExperiencePhoto[];
  experienceName: string;
}) {
  const [open, setOpen] = useState(false);
  const [initialIndex, setInitialIndex] = useState(0);

  if (photos.length === 0) {
    return null;
  }

  return (
    <>
      <div className="flex flex-wrap gap-2">
        {photos.map((photo, index) => (
          <button
            key={photo.id}
            type="button"
            onClick={() => {
              setInitialIndex(index);
              setOpen(true);
            }}
            className="relative h-16 w-20 cursor-zoom-in overflow-hidden rounded-lg border border-border"
            aria-label={`View photo ${index + 1} of ${photos.length} from ${experienceName}`}
          >
            <Image
              src={photo.url}
              alt={`${experienceName} photo ${index + 1}`}
              fill
              sizes="80px"
              className="object-cover"
            />
          </button>
        ))}
      </div>

      <ImageLightbox
        images={photos.map((photo, index) => ({
          url: photo.url,
          alt: `${experienceName} photo ${index + 1}`,
        }))}
        initialIndex={initialIndex}
        open={open}
        onClose={() => setOpen(false)}
        title={experienceName}
      />
    </>
  );
}
