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
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { deleteProjectAction, saveProjectOrderAction } from "@/app/admin/actions";
import type { AdminProject } from "@/lib/admin-data";

const HOME_LIMIT = 6;

function SortableProjectCard({
  project,
  onDelete,
}: {
  project: AdminProject;
  onDelete: (project: AdminProject) => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } =
    useSortable({ id: project.id });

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
      <div className="order-1 w-full overflow-hidden rounded-md border border-border bg-surface-tertiary md:order-2 md:h-[88px] md:w-[144px] md:shrink-0">
        {project.coverUrl ? (
          <img
            src={project.coverUrl}
            alt=""
            className="aspect-[16/10] w-full object-cover md:aspect-auto md:size-full"
          />
        ) : (
          <div className="aspect-[16/10] w-full md:aspect-auto md:h-full" />
        )}
      </div>
      <div className="order-2 flex min-w-0 w-full flex-1 flex-col gap-2 md:order-3">
        <h2 className="text-[20px] font-bold leading-[1.3] text-heading">
          {project.title}
        </h2>
        <p className="text-[14px] leading-[1.6] text-body">{project.shortDescription}</p>
        {project.techStack.length > 0 ? (
          <div className="flex flex-wrap gap-1.5">
            {project.techStack.map((tech) => (
              <span
                key={tech}
                className="rounded-sm bg-surface-tertiary px-2 py-1 text-[12px] font-semibold uppercase leading-[1.3] tracking-[0.04em] text-body"
              >
                {tech}
              </span>
            ))}
          </div>
        ) : null}
      </div>
      <div className="order-3 flex items-center justify-between gap-2 md:contents">
        <button
          type="button"
          className="relative size-6 shrink-0 cursor-grab opacity-70 active:cursor-grabbing md:order-1"
          aria-label={`Reorder ${project.title}`}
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
        <div className="flex shrink-0 items-center gap-2 md:order-4">
          <Link
            href={`/admin/projects/${project.id}`}
            className="rounded-md border border-border bg-surface px-3 py-2 text-[14px] font-medium leading-[1.4] text-heading hover:bg-surface-tertiary"
          >
            Edit
          </Link>
          <button
            type="button"
            onClick={() => onDelete(project)}
            className="rounded-md px-3 py-2 text-[14px] font-medium leading-[1.4] text-danger-text hover:bg-danger-surface"
          >
            Delete
          </button>
        </div>
      </div>
    </article>
  );
}

export function ProjectsManager({ projects }: { projects: AdminProject[] }) {
  const [items, setItems] = useState(projects);
  const [savedIds, setSavedIds] = useState(projects.map((project) => project.id));
  const [pendingDelete, setPendingDelete] = useState<AdminProject | null>(null);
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
    setItems(projects);
    setSavedIds(projects.map((project) => project.id));
  }, [projects]);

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
      const result = await saveProjectOrderAction(itemIds);
      if (result.error) {
        setError(result.error);
        setMessage(null);
        return;
      }

      setSavedIds(itemIds);
      setError(null);
      setMessage(result.success ?? "Project order saved.");
    });
  }

  function handleConfirmDelete() {
    if (!pendingDelete) {
      return;
    }

    const projectId = pendingDelete.id;
    startTransition(async () => {
      const result = await deleteProjectAction(projectId);
      if (result.error) {
        setError(result.error);
        setMessage(null);
        setPendingDelete(null);
        return;
      }

      setItems((current) => current.filter((item) => item.id !== projectId));
      setSavedIds((current) => current.filter((id) => id !== projectId));
      setPendingDelete(null);
      setError(null);
      setMessage(result.success ?? "Project deleted.");
    });
  }

  return (
    <main className="flex flex-col gap-6 p-4 sm:p-6 lg:p-10">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 flex-1 flex-col gap-2">
          <h1 className="text-[30px] font-bold leading-[1.25] text-heading">Projects</h1>
          <p className="text-[16px] leading-[1.6] text-body">
            Drag cards to set the public order. The first 6 appear on Home.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleSaveOrder}
            disabled={!orderChanged || isPending}
            className="rounded-md border border-border bg-surface px-4 py-2 text-[14px] font-medium leading-[1.4] text-heading hover:bg-surface-tertiary disabled:opacity-40"
          >
            {isPending && orderChanged ? "Saving..." : "Save order"}
          </button>
          <Link
            href="/admin/projects/new"
            className="rounded-md bg-primary px-4 py-2 text-[14px] font-medium leading-[1.4] text-on-primary hover:bg-primary-hover active:bg-primary-active"
          >
            Add project
          </Link>
        </div>
      </header>

      <p className="text-[14px] font-medium leading-[1.4] text-body">
        {items.length} {items.length === 1 ? "project" : "projects"} · {shownOnHome} shown
        on Home
      </p>

      {error ? <p className="text-[14px] text-danger-text">{error}</p> : null}
      {message ? <p className="text-[14px] text-heading">{message}</p> : null}

      {items.length === 0 ? (
        <p className="rounded-xl border border-border bg-surface p-6 text-[14px] text-body">
          No projects yet. Add a project to show it on the public site.
        </p>
      ) : (
        <DndContext
          id="admin-projects"
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragEnd={handleDragEnd}
        >
          <SortableContext items={itemIds} strategy={verticalListSortingStrategy}>
            <div className="flex flex-col gap-4">
              {items.map((project, index) => (
                <div key={project.id} className="flex flex-col gap-4">
                  {index === HOME_LIMIT ? (
                    <div className="flex items-center gap-3">
                      <div className="hidden h-px flex-1 bg-border sm:block" />
                      <p className="w-full text-center text-[12px] font-medium leading-[1.4] text-body sm:w-auto sm:shrink-0">
                        Shown on Home (Top 6 above) · Other projects below
                      </p>
                      <div className="hidden h-px flex-1 bg-border sm:block" />
                    </div>
                  ) : null}
                  <SortableProjectCard project={project} onDelete={setPendingDelete} />
                </div>
              ))}
            </div>
          </SortableContext>
        </DndContext>
      )}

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
            aria-labelledby="delete-project-title"
            className="relative z-10 flex w-full max-w-[408px] flex-col gap-4 rounded-lg border border-border bg-surface p-6 shadow-modal"
          >
            <h2
              id="delete-project-title"
              className="text-[20px] font-bold leading-[1.3] text-heading"
            >
              Delete project
            </h2>
            <p className="text-[14px] leading-[1.6] text-body">
              Delete <span className="font-medium text-heading">{pendingDelete.title}</span>?
              This removes the project and its images.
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
