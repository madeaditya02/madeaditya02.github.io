"use client";

import { useRouter } from "next/navigation";
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  useTransition,
  type DragEvent,
} from "react";
import {
  DndContext,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  arrayMove,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { deleteExperienceAction, saveExperienceAction } from "@/app/admin/actions";
import type { AdminExperienceEditor } from "@/lib/admin-data";
import { toExperienceDateValue } from "@/lib/experience-dates";

const VISIBLE_SLIDES = 2;
const SLIDE_GAP_PX = 8;
const CATEGORIES = ["Event", "Organization", "Work"] as const;
const ALLOWED_IMAGE_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
  "image/svg+xml",
]);

type EditorPhoto = {
  id: string;
  url: string;
  uploaded?: boolean;
};

type ExperienceFormProps = {
  mode: "new" | "edit";
  experience?: AdminExperienceEditor;
};

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <label className="flex w-full flex-col gap-2">
      <span className="text-[14px] font-medium leading-[1.5] text-heading">{label}</span>
      {children}
    </label>
  );
}

const inputClassName =
  "w-full rounded-md border border-border bg-surface px-3 py-2.5 text-[14px] leading-[1.5] text-heading outline-none focus:border-primary";

async function uploadPhoto(file: File) {
  const formData = new FormData();
  formData.set("file", file);
  formData.set("folder", "experiences");

  const response = await fetch("/api/admin/upload", {
    method: "POST",
    body: formData,
  });
  const payload = (await response.json()) as { url?: string; error?: string };

  if (!response.ok || !payload.url) {
    throw new Error(payload.error ?? "Could not upload photo.");
  }

  return payload.url;
}

async function deleteUnsavedUpload(url: string) {
  await fetch("/api/admin/upload", {
    method: "DELETE",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ url }),
  });
}

function SortablePhotoSlide({
  photo,
  onRemove,
}: {
  photo: EditorPhoto;
  onRemove: (id: string) => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } =
    useSortable({ id: photo.id });

  return (
    <div
      ref={setNodeRef}
      data-image-slide=""
      style={{
        transform: CSS.Transform.toString(transform),
        transition,
      }}
      className={`flex w-full items-center gap-2 rounded-md border bg-surface p-2 ${
        isDragging ? "border-[#cbd5e1] bg-[#f8fafc]" : "border-border"
      }`}
    >
      <button
        type="button"
        className="relative size-6 shrink-0 cursor-grab opacity-70 active:cursor-grabbing"
        aria-label="Reorder photo"
        {...attributes}
        {...listeners}
      >
        <img
          src="/icons/drag-handle.svg"
          alt=""
          width={9}
          height={15}
          className="absolute top-[4.5px] left-[7.5px]"
        />
      </button>
      <div className="relative h-26 lg:h-32 min-w-0 flex-1 overflow-hidden rounded-md border border-border bg-surface-tertiary">
        <img src={photo.url} alt="" className="size-full object-cover" />
      </div>
      <button
        type="button"
        onClick={() => onRemove(photo.id)}
        className="px-1.5 py-1 text-[16px] font-medium leading-[1.5] text-danger-text"
        aria-label="Remove photo"
      >
        ×
      </button>
    </div>
  );
}

function ExperiencePhotosPanel({
  photos,
  onChange,
  onError,
}: {
  photos: EditorPhoto[];
  onChange: (next: EditorPhoto[]) => void;
  onError: (message: string) => void;
}) {
  const [dropActive, setDropActive] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [showingStart, setShowingStart] = useState(photos.length === 0 ? 0 : 1);
  const [showingEnd, setShowingEnd] = useState(Math.min(VISIBLE_SLIDES, photos.length));
  const [canScrollUp, setCanScrollUp] = useState(false);
  const [canScrollDown, setCanScrollDown] = useState(photos.length > VISIBLE_SLIDES);
  const [listMaxHeight, setListMaxHeight] = useState<number | undefined>(undefined);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
  );
  const photoIds = useMemo(() => photos.map((photo) => photo.id), [photos]);

  function getSlideStride() {
    const firstSlide = listRef.current?.querySelector<HTMLElement>("[data-image-slide]");
    return (firstSlide?.offsetHeight ?? 106) + SLIDE_GAP_PX;
  }

  function updateScrollState() {
    const container = listRef.current;
    if (!container || photos.length === 0) {
      setShowingStart(0);
      setShowingEnd(0);
      setCanScrollUp(false);
      setCanScrollDown(false);
      return;
    }

    const slides = [...container.querySelectorAll<HTMLElement>("[data-image-slide]")];
    const containerRect = container.getBoundingClientRect();
    let firstVisible = -1;
    let lastVisible = -1;

    slides.forEach((slide, index) => {
      const slideRect = slide.getBoundingClientRect();
      const visiblePx =
        Math.min(slideRect.bottom, containerRect.bottom) -
        Math.max(slideRect.top, containerRect.top);
      if (visiblePx > slideRect.height * 0.45) {
        if (firstVisible === -1) {
          firstVisible = index;
        }
        lastVisible = index;
      }
    });

    if (firstVisible === -1) {
      firstVisible = 0;
      lastVisible = Math.min(VISIBLE_SLIDES, photos.length) - 1;
    }

    setShowingStart(firstVisible + 1);
    setShowingEnd(lastVisible + 1);
    setCanScrollUp(container.scrollTop > 1);
    setCanScrollDown(container.scrollTop + container.clientHeight < container.scrollHeight - 1);
  }

  useEffect(() => {
    const container = listRef.current;
    const firstSlide = container?.querySelector<HTMLElement>("[data-image-slide]");
    if (firstSlide) {
      setListMaxHeight(firstSlide.offsetHeight * VISIBLE_SLIDES + SLIDE_GAP_PX + 32);
    } else {
      setListMaxHeight(undefined);
    }
    updateScrollState();
  }, [photos]);

  async function addFiles(fileList: FileList | File[]) {
    const files = Array.from(fileList).filter((file) => ALLOWED_IMAGE_TYPES.has(file.type));
    if (files.length === 0) {
      return;
    }

    setUploading(true);
    try {
      const uploaded: EditorPhoto[] = [];
      for (const file of files) {
        const url = await uploadPhoto(file);
        uploaded.push({
          id: crypto.randomUUID(),
          url,
          uploaded: true,
        });
      }
      onChange([...photos, ...uploaded]);
    } catch (error) {
      onError(error instanceof Error ? error.message : "Could not upload photos.");
    } finally {
      setUploading(false);
    }
  }

  async function handleRemove(id: string) {
    const target = photos.find((photo) => photo.id === id);
    onChange(photos.filter((photo) => photo.id !== id));
    if (target?.uploaded) {
      await deleteUnsavedUpload(target.url);
    }
  }

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    if (!over || active.id === over.id) {
      return;
    }

    const oldIndex = photos.findIndex((photo) => photo.id === active.id);
    const newIndex = photos.findIndex((photo) => photo.id === over.id);
    if (oldIndex < 0 || newIndex < 0) {
      return;
    }

    onChange(arrayMove(photos, oldIndex, newIndex));
  }

  function handleDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setDropActive(false);
    if (event.dataTransfer.files.length > 0) {
      void addFiles(event.dataTransfer.files);
    }
  }

  function scrollBySlide(direction: -1 | 1) {
    listRef.current?.scrollBy({
      top: direction * getSlideStride(),
      behavior: "smooth",
    });
  }

  return (
    <section className="flex w-full min-w-0 flex-col gap-4 rounded-xl border border-border bg-surface p-6">
      <h2 className="text-[20px] font-bold leading-[1.5] text-heading">Experience Photos</h2>
      <p className="text-[14px] leading-[1.5] text-body">
        Photos uploaded here will also appear in Manage Gallery.
      </p>

      <div className="flex w-full flex-col gap-2">
        <button
          type="button"
          onClick={() => scrollBySlide(-1)}
          disabled={!canScrollUp}
          className="flex w-full items-center justify-center rounded-md px-2.5 py-1 disabled:opacity-40"
          aria-label="Previous photos"
        >
          <img
            src="/icons/chevron-down.svg"
            alt=""
            width={24}
            height={24}
            className="rotate-180"
          />
        </button>

        {photos.length === 0 ? (
          <p className="rounded-md border border-border px-3 py-6 text-center text-[14px] text-body">
            No photos yet.
          </p>
        ) : (
          <DndContext
            id="experience-photos"
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragEnd={handleDragEnd}
          >
            <SortableContext items={photoIds} strategy={verticalListSortingStrategy}>
              <div
                ref={listRef}
                onScroll={updateScrollState}
                style={listMaxHeight ? { maxHeight: listMaxHeight } : undefined}
                className="flex max-h-[320px] flex-col gap-2 overflow-y-auto scroll-smooth"
              >
                {photos.map((photo) => (
                  <SortablePhotoSlide key={photo.id} photo={photo} onRemove={handleRemove} />
                ))}
              </div>
            </SortableContext>
          </DndContext>
        )}

        <button
          type="button"
          onClick={() => scrollBySlide(1)}
          disabled={!canScrollDown}
          className="flex w-full items-center justify-center rounded-md px-2.5 py-1 disabled:opacity-40"
          aria-label="Next photos"
        >
          <img src="/icons/chevron-down.svg" alt="" width={24} height={24} />
        </button>
      </div>

      <p className="text-[12px] font-medium leading-[1.4] text-body">
        {photos.length === 0
          ? "Showing 0 of 0"
          : showingStart === showingEnd
            ? `Showing ${showingStart} of ${photos.length}`
            : `Showing ${showingStart}–${showingEnd} of ${photos.length}`}
      </p>

      <div
        onDragOver={(event) => {
          event.preventDefault();
          setDropActive(true);
        }}
        onDragLeave={() => setDropActive(false)}
        onDrop={handleDrop}
        className={`flex w-full flex-col items-center justify-center rounded-md border border-dashed p-4 ${
          dropActive ? "border-primary bg-surface-secondary" : "border-border bg-surface"
        }`}
      >
        <p className="w-full text-center text-[14px] leading-[1.5] text-body">
          Drop photos here, or choose multiple files.
        </p>
      </div>

      <input
        ref={fileInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/gif,image/svg+xml"
        multiple
        className="hidden"
        onChange={(event) => {
          if (event.target.files) {
            void addFiles(event.target.files);
          }
          event.target.value = "";
        }}
      />
      <button
        type="button"
        onClick={() => fileInputRef.current?.click()}
        disabled={uploading}
        className="w-fit rounded-md bg-primary px-4 py-2 text-[14px] font-medium leading-[1.5] text-on-primary hover:bg-primary-hover active:bg-primary-active disabled:opacity-40"
      >
        {uploading ? "Uploading..." : "Upload photos"}
      </button>
    </section>
  );
}

export function ExperienceForm({ mode, experience }: ExperienceFormProps) {
  const router = useRouter();
  const [role, setRole] = useState(experience?.role ?? "");
  const [category, setCategory] = useState<(typeof CATEGORIES)[number] | "">(
    CATEGORIES.includes(experience?.category as (typeof CATEGORIES)[number])
      ? (experience?.category as (typeof CATEGORIES)[number])
      : "",
  );
  const [organization, setOrganization] = useState(experience?.organization ?? "");
  const [startDate, setStartDate] = useState(toExperienceDateValue(experience?.startDate));
  const [endDate, setEndDate] = useState(() => {
    if (!experience || experience.isOngoing) {
      return "";
    }
    return toExperienceDateValue(experience.endDate);
  });
  const [isOngoing, setIsOngoing] = useState(experience?.isOngoing ?? false);
  const [description, setDescription] = useState(experience?.description ?? "");
  const [photos, setPhotos] = useState<EditorPhoto[]>(
    experience?.photos.map((photo) => ({ id: photo.id, url: photo.url })) ?? [],
  );
  const [error, setError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    if (!experience) {
      return;
    }

    setRole(experience.role);
    setCategory(
      CATEGORIES.includes(experience.category as (typeof CATEGORIES)[number])
        ? (experience.category as (typeof CATEGORIES)[number])
        : "",
    );
    setOrganization(experience.organization);
    setStartDate(toExperienceDateValue(experience.startDate));
    setEndDate(
      experience.isOngoing ? "" : toExperienceDateValue(experience.endDate),
    );
    setIsOngoing(experience.isOngoing);
    setDescription(experience.description);
    setPhotos(experience.photos.map((photo) => ({ id: photo.id, url: photo.url })));
  }, [experience]);

  function handleSave() {
    setError(null);

    const formData = new FormData();
    if (experience?.id) {
      formData.set("id", experience.id);
    }
    formData.set("role", role);
    formData.set("category", category);
    formData.set("organization", organization);
    formData.set("startDate", startDate);
    formData.set("endDate", isOngoing ? "" : endDate);
    formData.set("isOngoing", isOngoing ? "true" : "false");
    formData.set("description", description);
    formData.set(
      "photoManifest",
      JSON.stringify(
        photos.map((photo) =>
          photo.uploaded
            ? { kind: "uploaded", url: photo.url }
            : { kind: "existing", id: photo.id, url: photo.url },
        ),
      ),
    );

    startTransition(async () => {
      const result = await saveExperienceAction(formData);
      if (result?.error) {
        setError(result.error);
      }
    });
  }

  function handleDelete() {
    if (!experience) {
      return;
    }

    startTransition(async () => {
      const result = await deleteExperienceAction(experience.id);
      if (result.error) {
        setError(result.error);
        setConfirmDelete(false);
        return;
      }

      router.push("/admin/experiences");
      router.refresh();
    });
  }

  const heading = mode === "new" ? "New Experience" : "Edit Experience";
  const crumb =
    mode === "new" ? "Experiences  /  New Experience" : "Experiences  /  Edit Experience";
  const saveLabel = mode === "new" ? "Create experience" : "Save changes";

  return (
    <main className="flex min-w-0 flex-col gap-6 overflow-x-hidden p-4 sm:p-6 lg:p-10">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex min-w-0 flex-1 flex-col gap-2">
          <p className="text-[14px] font-medium leading-[1.5] text-body">{crumb}</p>
          <h1 className="text-[30px] font-bold leading-[1.3] text-heading">{heading}</h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {mode === "edit" ? (
            <button
              type="button"
              onClick={() => setConfirmDelete(true)}
              className="rounded-md px-3 py-2 text-[14px] font-medium leading-[1.5] text-danger-text hover:bg-danger-surface"
            >
              Delete experience
            </button>
          ) : null}
          <button
            type="button"
            onClick={handleSave}
            disabled={isPending}
            className="rounded-md bg-primary px-4 py-2 text-[14px] font-medium leading-[1.5] text-on-primary hover:bg-primary-hover active:bg-primary-active disabled:opacity-40"
          >
            {isPending ? "Saving..." : saveLabel}
          </button>
        </div>
      </header>

      {error ? <p className="text-[14px] text-danger-text">{error}</p> : null}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1.45fr_1fr]">
        <section className="flex min-w-0 flex-col gap-4 rounded-xl border border-border bg-surface p-6">
          <Field label="Role / Title">
            <input
              value={role}
              onChange={(event) => setRole(event.target.value)}
              className={inputClassName}
            />
          </Field>

          <div className="flex w-full flex-col gap-2">
            <span className="text-[14px] font-medium leading-[1.5] text-heading">Category</span>
            <div className="flex flex-wrap gap-2">
              {CATEGORIES.map((option) => {
                const selected = category === option;
                return (
                  <button
                    key={option}
                    type="button"
                    onClick={() => setCategory(option)}
                    className={`rounded-pill border px-3 py-2 text-[14px] font-medium leading-[1.5] ${
                      selected
                        ? "border-primary bg-surface-secondary text-primary"
                        : "border-border bg-surface text-body"
                    }`}
                  >
                    {option}
                  </button>
                );
              })}
            </div>
          </div>

          <Field label="Organization">
            <input
              value={organization}
              onChange={(event) => setOrganization(event.target.value)}
              className={inputClassName}
            />
          </Field>

          <div className="flex w-full flex-col gap-2">
            <span className="text-[14px] font-medium leading-[1.5] text-heading">Date</span>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field label="Start Date">
                <input
                  type="date"
                  value={startDate}
                  onChange={(event) => setStartDate(event.target.value)}
                  className={inputClassName}
                />
              </Field>
              <Field label="End Date">
                <input
                  type="date"
                  value={endDate}
                  disabled={isOngoing}
                  onChange={(event) => setEndDate(event.target.value)}
                  className={`${inputClassName} disabled:bg-surface-tertiary`}
                />
              </Field>
            </div>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={isOngoing}
                onChange={(event) => {
                  setIsOngoing(event.target.checked);
                  if (event.target.checked) {
                    setEndDate("");
                  }
                }}
                className="size-4 rounded-sm border-border"
              />
              <span className="text-[14px] leading-[1.5] text-body">
                Currently ongoing (Present)
              </span>
            </label>
          </div>

          <Field label="Description">
            <textarea
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              className={`${inputClassName} h-40 resize-y p-3`}
            />
          </Field>
        </section>

        <ExperiencePhotosPanel photos={photos} onChange={setPhotos} onError={setError} />
      </div>

      {confirmDelete && experience ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <button
            type="button"
            aria-label="Cancel delete"
            className="absolute inset-0 bg-overlay/40"
            onClick={() => setConfirmDelete(false)}
          />
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-experience-title"
            className="relative z-10 flex w-full max-w-[408px] flex-col gap-4 rounded-lg border border-border bg-surface p-6 shadow-modal"
          >
            <h2
              id="delete-experience-title"
              className="text-[20px] font-bold leading-[1.3] text-heading"
            >
              Delete experience
            </h2>
            <p className="text-[14px] leading-[1.6] text-body">
              Delete <span className="font-medium text-heading">{experience.role}</span>? This
              removes the experience and its photos.
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmDelete(false)}
                className="rounded-md border border-border bg-surface px-4 py-2 text-[14px] font-medium text-heading"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDelete}
                disabled={isPending}
                className="rounded-md bg-danger px-4 py-2 text-[14px] font-medium text-on-primary disabled:opacity-40"
              >
                {isPending ? "Deleting..." : "Delete"}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </main>
  );
}
