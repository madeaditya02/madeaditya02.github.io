"use client";

import Link from "next/link";
import { useEffect, useMemo, useState, useTransition } from "react";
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
  rectSortingStrategy,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import {
  deleteExperienceAction,
  saveExperienceOrderAction,
  saveGalleryOrderAction,
} from "@/app/admin/actions";
import type { AdminExperience, AdminGalleryPhoto } from "@/lib/admin-data";

const HOME_LIMIT = 4;

function formatMonthYear(value: string) {
  const [year, month] = value.split("-").map(Number);
  return new Date(year, (month ?? 1) - 1, 1).toLocaleString("en-US", {
    month: "short",
    year: "numeric",
  });
}

function formatExperienceRange(
  startDate: string,
  endDate: string | null,
  isOngoing: boolean,
) {
  const startLabel = formatMonthYear(startDate);
  if (isOngoing) {
    return `${startLabel} - Present`;
  }
  if (!endDate) {
    return startLabel;
  }

  const endLabel = formatMonthYear(endDate);
  return startLabel === endLabel ? startLabel : `${startLabel} - ${endLabel}`;
}

function photoCountLabel(count: number) {
  return `${count} ${count === 1 ? "photo" : "photos"}`;
}

function SortableExperienceCard({
  experience,
  onDelete,
}: {
  experience: AdminExperience;
  onDelete: (experience: AdminExperience) => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } =
    useSortable({ id: experience.id });

  return (
    <article
      ref={setNodeRef}
      style={{
        transform: CSS.Transform.toString(transform),
        transition,
      }}
      className={`flex flex-col gap-4 rounded-xl border bg-surface p-4 md:flex-row md:items-center ${
        isDragging ? "border-[#cbd5e1] bg-[#f8fafc]" : "border-border"
      }`}
    >
      <div className="flex min-w-0 w-full flex-1 flex-col gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="text-[20px] font-bold leading-[1.3] text-heading">
            {experience.role}
          </h2>
          <span className="rounded-pill bg-surface-secondary px-2 py-1 text-[12px] font-semibold leading-[1.5] text-primary">
            {experience.category}
          </span>
        </div>
        <p className="text-[14px] font-medium leading-[1.5] text-body">
          {experience.organization} ·{" "}
          {formatExperienceRange(
            experience.startDate,
            experience.endDate,
            experience.isOngoing,
          )}{" "}
          · {photoCountLabel(experience.photoCount)}
        </p>
        <p className="text-[14px] leading-[1.5] text-body">{experience.description}</p>
      </div>
      <div className="flex items-center justify-between gap-2 md:contents">
        <button
          type="button"
          className="relative size-6 shrink-0 cursor-grab opacity-70 active:cursor-grabbing md:order-first"
          aria-label={`Reorder ${experience.role}`}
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
        <div className="flex shrink-0 items-center gap-2">
          <Link
            href={`/admin/experiences/${experience.id}`}
            className="rounded-md border border-border bg-surface px-3 py-2 text-[14px] font-medium leading-[1.4] text-heading hover:bg-surface-tertiary"
          >
            Edit
          </Link>
          <button
            type="button"
            onClick={() => onDelete(experience)}
            className="rounded-md px-3 py-2 text-[14px] font-medium leading-[1.4] text-danger-text hover:bg-danger-surface"
          >
            Delete
          </button>
        </div>
      </div>
    </article>
  );
}

function SortableGalleryPhoto({ photo }: { photo: AdminGalleryPhoto }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } =
    useSortable({ id: photo.id });

  return (
    <article
      ref={setNodeRef}
      style={{
        transform: CSS.Transform.toString(transform),
        transition,
      }}
      className={`flex min-w-0 flex-col gap-2 rounded-md border bg-surface p-2 ${
        isDragging ? "border-[#cbd5e1] bg-[#f8fafc]" : "border-border"
      }`}
    >
      <div className="flex items-start gap-2">
        <button
          type="button"
          className="relative size-6 shrink-0 cursor-grab opacity-70 active:cursor-grabbing"
          aria-label={`Reorder photo from ${photo.experienceRole}`}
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
        <div className="h-[88px] min-w-0 flex-1 overflow-hidden rounded-md border border-border bg-surface-tertiary">
          <img src={photo.url} alt="" className="size-full object-cover" />
        </div>
      </div>
      <p className="w-full truncate text-center text-[12px] font-medium leading-[1.5] text-body">
        {photo.experienceRole}
      </p>
    </article>
  );
}

function GalleryModal({
  photos,
  experienceCount,
  onClose,
  onSaved,
}: {
  photos: AdminGalleryPhoto[];
  experienceCount: number;
  onClose: () => void;
  onSaved: (next: AdminGalleryPhoto[]) => void;
}) {
  const [items, setItems] = useState(photos);
  const [savedIds, setSavedIds] = useState(photos.map((photo) => photo.id));
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
  );
  const itemIds = useMemo(() => items.map((item) => item.id), [items]);
  const orderChanged = itemIds.join() !== savedIds.join();
  const homePhotos = items.slice(0, HOME_LIMIT);
  const otherPhotos = items.slice(HOME_LIMIT);

  useEffect(() => {
    setItems(photos);
    setSavedIds(photos.map((photo) => photo.id));
  }, [photos]);

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    if (!over || active.id === over.id) {
      return;
    }

    const oldIndex = items.findIndex((item) => item.id === active.id);
    const newIndex = items.findIndex((item) => item.id === over.id);
    setItems(arrayMove(items, oldIndex, newIndex));
    setError(null);
  }

  function handleSaveOrder() {
    startTransition(async () => {
      const result = await saveGalleryOrderAction(itemIds);
      if (result.error) {
        setError(result.error);
        return;
      }

      setSavedIds(itemIds);
      onSaved(items);
    });
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <button
        type="button"
        aria-label="Close gallery"
        className="absolute inset-0 bg-overlay/40"
        onClick={onClose}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="manage-gallery-title"
        className="relative z-10 flex max-h-[85vh] w-full max-w-[920px] flex-col rounded-xl border border-border bg-surface p-6 shadow-modal"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 flex-1 flex-col gap-2">
            <h2
              id="manage-gallery-title"
              className="text-[20px] font-bold leading-[1.3] text-heading"
            >
              Manage Experience Gallery
            </h2>
            <p className="text-[14px] leading-[1.5] text-body">
              Drag photos to reorder. The first 4 appear on Home.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="px-2 py-1 text-[20px] font-medium leading-[1.3] text-body"
            aria-label="Close"
          >
            ×
          </button>
        </div>

        <div className="mt-4 min-h-0 flex-1 overflow-y-auto">
          {error ? <p className="mb-3 text-[14px] text-danger-text">{error}</p> : null}
          {items.length === 0 ? (
            <p className="text-[14px] text-body">No experience photos yet.</p>
          ) : (
            <DndContext
              id="admin-experience-gallery"
              sensors={sensors}
              collisionDetection={closestCenter}
              onDragEnd={handleDragEnd}
            >
              <SortableContext items={itemIds} strategy={rectSortingStrategy}>
                <div className="flex flex-col gap-3">
                  <p className="text-[12px] font-semibold leading-[1.5] text-body">
                    Shown on Home (Top 4)
                  </p>
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
                    {homePhotos.map((photo) => (
                      <SortableGalleryPhoto key={photo.id} photo={photo} />
                    ))}
                  </div>
                  {otherPhotos.length > 0 ? (
                    <>
                      <div className="h-px w-full bg-border" />
                      <p className="text-[12px] font-semibold leading-[1.5] text-body">
                        Other experience photos
                      </p>
                      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
                        {otherPhotos.map((photo) => (
                          <SortableGalleryPhoto key={photo.id} photo={photo} />
                        ))}
                      </div>
                    </>
                  ) : null}
                </div>
              </SortableContext>
            </DndContext>
          )}
        </div>

        <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-[14px] font-medium leading-[1.5] text-body">
            {items.length} {items.length === 1 ? "photo" : "photos"} from {experienceCount}{" "}
            {experienceCount === 1 ? "experience" : "experiences"}
          </p>
          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-md border border-border bg-surface px-4 py-2 text-[14px] font-medium leading-[1.5] text-heading"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSaveOrder}
              disabled={!orderChanged || isPending}
              className="rounded-md bg-primary px-4 py-2 text-[14px] font-medium leading-[1.5] text-on-primary hover:bg-primary-hover active:bg-primary-active disabled:opacity-40"
            >
              {isPending ? "Saving..." : "Save order"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export function ExperiencesManager({
  experiences,
  galleryPhotos,
}: {
  experiences: AdminExperience[];
  galleryPhotos: AdminGalleryPhoto[];
}) {
  const [items, setItems] = useState(experiences);
  const [savedIds, setSavedIds] = useState(experiences.map((experience) => experience.id));
  const [photos, setPhotos] = useState(galleryPhotos);
  const [galleryOpen, setGalleryOpen] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<AdminExperience | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
  );
  const itemIds = useMemo(() => items.map((item) => item.id), [items]);
  const orderChanged = itemIds.join() !== savedIds.join();
  const shownOnHome = Math.min(items.length, HOME_LIMIT);

  useEffect(() => {
    setItems(experiences);
    setSavedIds(experiences.map((experience) => experience.id));
  }, [experiences]);

  useEffect(() => {
    setPhotos(galleryPhotos);
  }, [galleryPhotos]);

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    if (!over || active.id === over.id) {
      return;
    }

    const oldIndex = items.findIndex((item) => item.id === active.id);
    const newIndex = items.findIndex((item) => item.id === over.id);
    setItems(arrayMove(items, oldIndex, newIndex));
    setMessage(null);
    setError(null);
  }

  function handleSaveOrder() {
    startTransition(async () => {
      const result = await saveExperienceOrderAction(itemIds);
      if (result.error) {
        setError(result.error);
        setMessage(null);
        return;
      }

      setSavedIds(itemIds);
      setError(null);
      setMessage(result.success ?? "Experience order saved.");
    });
  }

  function handleConfirmDelete() {
    if (!pendingDelete) {
      return;
    }

    const experienceId = pendingDelete.id;
    startTransition(async () => {
      const result = await deleteExperienceAction(experienceId);
      if (result.error) {
        setError(result.error);
        setMessage(null);
        setPendingDelete(null);
        return;
      }

      setItems((current) => current.filter((item) => item.id !== experienceId));
      setSavedIds((current) => current.filter((id) => id !== experienceId));
      setPhotos((current) => current.filter((photo) => photo.experienceId !== experienceId));
      setPendingDelete(null);
      setError(null);
      setMessage(result.success ?? "Experience deleted.");
    });
  }

  return (
    <main className="flex flex-col gap-6 p-4 sm:p-6 lg:p-10">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 flex-1 flex-col gap-2">
          <h1 className="text-[30px] font-bold leading-[1.3] text-heading">Experiences</h1>
          <p className="text-[16px] leading-[1.5] text-body">
            Drag cards to set the public order. The first 4 appear on Home.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {orderChanged ? (
            <button
              type="button"
              onClick={handleSaveOrder}
              disabled={isPending}
              className="rounded-md border border-border bg-surface px-4 py-2 text-[14px] font-medium leading-[1.4] text-heading hover:bg-surface-tertiary disabled:opacity-40"
            >
              {isPending ? "Saving..." : "Save order"}
            </button>
          ) : null}
          <button
            type="button"
            onClick={() => setGalleryOpen(true)}
            className="rounded-md border border-border bg-surface px-4 py-2 text-[14px] font-medium leading-[1.4] text-heading hover:bg-surface-tertiary"
          >
            Manage Gallery
          </button>
          <Link
            href="/admin/experiences/new"
            className="rounded-md bg-primary px-4 py-2 text-[14px] font-medium leading-[1.4] text-on-primary hover:bg-primary-hover active:bg-primary-active"
          >
            Add experience
          </Link>
        </div>
      </header>

      <p className="text-[14px] font-medium leading-[1.4] text-body">
        {items.length} {items.length === 1 ? "experience" : "experiences"} · {shownOnHome}{" "}
        shown on Home
      </p>

      {error ? <p className="text-[14px] text-danger-text">{error}</p> : null}
      {message ? <p className="text-[14px] text-heading">{message}</p> : null}

      {items.length === 0 ? (
        <p className="rounded-xl border border-border bg-surface p-6 text-[14px] text-body">
          No experiences yet. Add an experience to show it on the public site.
        </p>
      ) : (
        <DndContext
          id="admin-experiences"
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragEnd={handleDragEnd}
        >
          <SortableContext items={itemIds} strategy={verticalListSortingStrategy}>
            <div className="flex flex-col gap-4">
              {items.map((experience, index) => (
                <div key={experience.id} className="flex flex-col gap-4">
                  {index === HOME_LIMIT ? (
                    <div className="flex items-center gap-3">
                      <p className="shrink-0 text-[12px] font-semibold leading-[1.5] text-body">
                        Shown on Home (Top 4 above) · Other experiences below
                      </p>
                      <div className="h-px min-w-0 flex-1 bg-border" />
                    </div>
                  ) : null}
                  <SortableExperienceCard
                    experience={experience}
                    onDelete={setPendingDelete}
                  />
                </div>
              ))}
            </div>
          </SortableContext>
        </DndContext>
      )}

      {galleryOpen ? (
        <GalleryModal
          photos={photos}
          experienceCount={items.length}
          onClose={() => setGalleryOpen(false)}
          onSaved={(next) => {
            setPhotos(next);
            setGalleryOpen(false);
            setMessage("Gallery order saved.");
          }}
        />
      ) : null}

      {pendingDelete ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <button
            type="button"
            aria-label="Cancel delete"
            className="absolute inset-0 bg-overlay/40"
            onClick={() => setPendingDelete(null)}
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
              Delete <span className="font-medium text-heading">{pendingDelete.role}</span>?
              This removes the experience and its photos.
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setPendingDelete(null)}
                className="rounded-md border border-border bg-surface px-4 py-2 text-[14px] font-medium text-heading"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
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
