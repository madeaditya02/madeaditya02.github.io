"use client";

import { useRouter } from "next/navigation";
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  useTransition,
  type DragEvent,
  type KeyboardEvent,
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
import { LuChevronDown, LuChevronUp, LuGripVertical, LuX } from "react-icons/lu";
import { deleteProjectAction, saveProjectAction } from "@/app/admin/actions";
import type { AdminProjectEditor } from "@/lib/admin-data";

const VISIBLE_SLIDES = 2;
const SLIDE_GAP_PX = 8;
const ALLOWED_IMAGE_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
  "image/svg+xml",
]);

type EditorImage = {
  id: string;
  url: string;
  file?: File;
};

type ProjectFormProps = {
  mode: "new" | "edit";
  skillNames: string[];
  project?: AdminProjectEditor;
};

function slugify(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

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

function TechStackInput({
  value,
  suggestions,
  onChange,
}: {
  value: string[];
  suggestions: string[];
  onChange: (next: string[]) => void;
}) {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const rootRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const selectedKeys = useMemo(
    () => new Set(value.map((item) => item.toLowerCase())),
    [value],
  );

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return suggestions.filter((name) => {
      if (selectedKeys.has(name.toLowerCase())) {
        return false;
      }
      return needle.length === 0 || name.toLowerCase().includes(needle);
    });
  }, [query, selectedKeys, suggestions]);

  const canAddCustom =
    query.trim().length > 0 &&
    !selectedKeys.has(query.trim().toLowerCase()) &&
    !filtered.some((name) => name.toLowerCase() === query.trim().toLowerCase());

  const options = canAddCustom ? [...filtered, `Add “${query.trim()}”`] : filtered;

  useEffect(() => {
    function handlePointerDown(event: MouseEvent) {
      if (!rootRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    }

    document.addEventListener("mousedown", handlePointerDown);
    return () => document.removeEventListener("mousedown", handlePointerDown);
  }, []);

  function addTag(raw: string) {
    const next = raw.trim();
    if (!next || selectedKeys.has(next.toLowerCase())) {
      setQuery("");
      return;
    }

    const matched = suggestions.find((name) => name.toLowerCase() === next.toLowerCase());
    onChange([...value, matched ?? next]);
    setQuery("");
    setActiveIndex(0);
    setOpen(true);
  }

  function removeTag(tag: string) {
    onChange(value.filter((item) => item !== tag));
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setOpen(true);
      setActiveIndex((current) => Math.min(current + 1, Math.max(options.length - 1, 0)));
      return;
    }

    if (event.key === "ArrowUp") {
      event.preventDefault();
      setActiveIndex((current) => Math.max(current - 1, 0));
      return;
    }

    if (event.key === "Enter") {
      event.preventDefault();
      if (open && options[activeIndex]) {
        const option = options[activeIndex];
        addTag(option.startsWith("Add “") ? query : option);
        return;
      }
      addTag(query);
      return;
    }

    if (event.key === "Escape") {
      setOpen(false);
      return;
    }

    if (event.key === "Backspace" && query.length === 0 && value.length > 0) {
      removeTag(value[value.length - 1]);
    }
  }

  return (
    <div ref={rootRef} className="relative w-full">
      <div
        className="flex min-h-[42px] w-full flex-wrap items-center gap-2 rounded-md border border-border bg-surface px-3 py-2 focus-within:border-primary"
        onClick={() => inputRef.current?.focus()}
      >
        {value.map((tag) => (
          <span
            key={tag}
            className="inline-flex items-center gap-1 rounded-sm bg-surface-tertiary px-2 py-1 text-[12px] font-semibold uppercase leading-[1.5] text-body"
          >
            {tag}
            <button
              type="button"
              onClick={(event) => {
                event.stopPropagation();
                removeTag(tag);
              }}
              className="text-[12px] leading-none text-body hover:text-heading"
              aria-label={`Remove ${tag}`}
            >
              <LuX className="size-3" aria-hidden="true" />
            </button>
          </span>
        ))}
        <input
          ref={inputRef}
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setOpen(true);
            setActiveIndex(0);
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={handleKeyDown}
          placeholder="Add tech stack and press Enter..."
          className="min-w-[160px] flex-1 bg-transparent text-[14px] leading-[1.5] text-heading outline-none placeholder:text-body"
        />
      </div>
      {open && options.length > 0 ? (
        <ul className="absolute z-20 mt-1 max-h-48 w-full overflow-auto rounded-md border border-border bg-surface py-1 shadow-modal">
          {options.map((option, index) => (
            <li key={option}>
              <button
                type="button"
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => addTag(option.startsWith("Add “") ? query : option)}
                className={`flex w-full px-3 py-2 text-left text-[14px] leading-[1.5] ${
                  index === activeIndex
                    ? "bg-surface-secondary text-primary"
                    : "text-heading hover:bg-surface-tertiary"
                }`}
              >
                {option}
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

function SortableImageSlide({
  image,
  isCover,
  onRemove,
}: {
  image: EditorImage;
  isCover: boolean;
  onRemove: (id: string) => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } =
    useSortable({ id: image.id });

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
        className="flex size-6 shrink-0 cursor-grab items-center justify-center text-[#545F73] opacity-70 active:cursor-grabbing"
        aria-label="Reorder image"
        {...attributes}
        {...listeners}
      >
        <LuGripVertical className="size-[15px]" aria-hidden="true" />
      </button>
      <div className="relative h-[88px] min-w-0 flex-1 overflow-hidden rounded-md border border-border bg-surface-tertiary">
        <img src={image.url} alt="" className="size-full object-cover" />
        {isCover ? (
          <span className="absolute top-[7px] right-2 rounded-pill bg-surface-secondary px-2 py-1 text-[12px] font-semibold leading-[1.5] text-primary">
            Cover
          </span>
        ) : null}
      </div>
      <button
        type="button"
        onClick={() => onRemove(image.id)}
        className="px-1.5 py-1 text-[16px] font-medium leading-[1.5] text-danger-text"
        aria-label="Remove image"
      >
        <LuX className="size-4" aria-hidden="true" />
      </button>
    </div>
  );
}

function ProjectImagesPanel({
  images,
  onChange,
}: {
  images: EditorImage[];
  onChange: (next: EditorImage[]) => void;
}) {
  const [dropActive, setDropActive] = useState(false);
  const [showingStart, setShowingStart] = useState(images.length === 0 ? 0 : 1);
  const [showingEnd, setShowingEnd] = useState(Math.min(VISIBLE_SLIDES, images.length));
  const [canScrollUp, setCanScrollUp] = useState(false);
  const [canScrollDown, setCanScrollDown] = useState(images.length > VISIBLE_SLIDES);
  const [listMaxHeight, setListMaxHeight] = useState<number | undefined>(undefined);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
  );
  const imageIds = useMemo(() => images.map((image) => image.id), [images]);

  function getSlideStride() {
    const firstSlide = listRef.current?.querySelector<HTMLElement>("[data-image-slide]");
    return (firstSlide?.offsetHeight ?? 106) + SLIDE_GAP_PX;
  }

  function updateScrollState() {
    const container = listRef.current;
    if (!container || images.length === 0) {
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
      lastVisible = Math.min(VISIBLE_SLIDES, images.length) - 1;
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
  }, [images]);

  function addFiles(fileList: FileList | File[]) {
    const files = Array.from(fileList).filter((file) => ALLOWED_IMAGE_TYPES.has(file.type));
    if (files.length === 0) {
      return;
    }

    onChange([
      ...images,
      ...files.map((file) => ({
        id: crypto.randomUUID(),
        url: URL.createObjectURL(file),
        file,
      })),
    ]);
  }

  function handleRemove(id: string) {
    const target = images.find((image) => image.id === id);
    if (target?.file) {
      URL.revokeObjectURL(target.url);
    }
    onChange(images.filter((image) => image.id !== id));
  }

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    if (!over || active.id === over.id) {
      return;
    }

    const oldIndex = images.findIndex((image) => image.id === active.id);
    const newIndex = images.findIndex((image) => image.id === over.id);
    if (oldIndex < 0 || newIndex < 0) {
      return;
    }

    onChange(arrayMove(images, oldIndex, newIndex));
  }

  function handleDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setDropActive(false);
    if (event.dataTransfer.files.length > 0) {
      addFiles(event.dataTransfer.files);
    }
  }

  function scrollBySlide(direction: -1 | 1) {
    listRef.current?.scrollBy({
      top: direction * getSlideStride(),
      behavior: "smooth",
    });
  }

  return (
    <section className="flex w-full min-w-0 flex-col gap-4 rounded-xl border border-border bg-surface p-6 lg:col-span-1">
      <h2 className="text-[20px] font-bold leading-[1.5] text-heading">Project Images</h2>
      <p className="text-[14px] leading-[1.5] text-body">
        Drag to reorder. The first image is used as the public cover.
      </p>

      <div className="flex w-full flex-col gap-2">
        <button
          type="button"
          onClick={() => scrollBySlide(-1)}
          disabled={!canScrollUp}
          className="flex w-full items-center justify-center rounded-md px-2.5 py-1 disabled:opacity-40"
          aria-label="Previous images"
        >
          <LuChevronUp className="size-6 text-black" aria-hidden="true" />
        </button>

        {images.length === 0 ? (
          <p className="rounded-md border border-border px-3 py-6 text-center text-[14px] text-body">
            No images yet.
          </p>
        ) : (
          <DndContext
            id="project-images"
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragEnd={handleDragEnd}
          >
            <SortableContext items={imageIds} strategy={verticalListSortingStrategy}>
              <div
                ref={listRef}
                onScroll={updateScrollState}
                style={listMaxHeight ? { maxHeight: listMaxHeight } : undefined}
                className="flex max-h-[320px] flex-col gap-2 overflow-y-auto scroll-smooth"
              >
                {images.map((image) => (
                  <SortableImageSlide
                    key={image.id}
                    image={image}
                    isCover={images[0]?.id === image.id}
                    onRemove={handleRemove}
                  />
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
          aria-label="Next images"
        >
          <LuChevronDown className="size-6 text-black" aria-hidden="true" />
        </button>
      </div>

      <p className="text-[12px] font-medium leading-[1.4] text-body">
        {images.length === 0
          ? "Showing 0 of 0"
          : showingStart === showingEnd
            ? `Showing ${showingStart} of ${images.length}`
            : `Showing ${showingStart}–${showingEnd} of ${images.length}`}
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
          Drop images here, or choose multiple files.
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
            addFiles(event.target.files);
          }
          event.target.value = "";
        }}
      />
      <button
        type="button"
        onClick={() => fileInputRef.current?.click()}
        className="w-fit rounded-md bg-primary px-4 py-2 text-[14px] font-medium leading-[1.5] text-on-primary hover:bg-primary-hover active:bg-primary-active"
      >
        Upload images
      </button>
    </section>
  );
}

export function ProjectForm({ mode, skillNames, project }: ProjectFormProps) {
  const router = useRouter();
  const [title, setTitle] = useState(project?.title ?? "");
  const [slug, setSlug] = useState(project?.slug ?? "");
  const [slugTouched, setSlugTouched] = useState(mode === "edit");
  const [shortDescription, setShortDescription] = useState(project?.shortDescription ?? "");
  const [content, setContent] = useState(project?.content ?? "");
  const [techStack, setTechStack] = useState(project?.techStack ?? []);
  const [liveDemoUrl, setLiveDemoUrl] = useState(project?.liveDemoUrl ?? "");
  const [githubUrl, setGithubUrl] = useState(project?.githubUrl ?? "");
  const [images, setImages] = useState<EditorImage[]>(
    project?.images.map((image) => ({ id: image.id, url: image.url })) ?? [],
  );
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    if (!project) {
      return;
    }

    setTitle(project.title);
    setSlug(project.slug);
    setShortDescription(project.shortDescription);
    setContent(project.content);
    setTechStack(project.techStack);
    setLiveDemoUrl(project.liveDemoUrl ?? "");
    setGithubUrl(project.githubUrl ?? "");
    setImages((current) => {
      for (const image of current) {
        if (image.file) {
          URL.revokeObjectURL(image.url);
        }
      }
      return project.images.map((image) => ({ id: image.id, url: image.url }));
    });
  }, [project]);

  function handleTitleChange(value: string) {
    setTitle(value);
    if (!slugTouched) {
      setSlug(slugify(value));
    }
  }

  function handleSave() {
    setError(null);
    setMessage(null);

    const formData = new FormData();
    if (project?.id) {
      formData.set("id", project.id);
    }
    formData.set("title", title);
    formData.set("slug", slug);
    formData.set("shortDescription", shortDescription);
    formData.set("content", content);
    formData.set("liveDemoUrl", liveDemoUrl);
    formData.set("githubUrl", githubUrl);
    formData.set("techStack", JSON.stringify(techStack));

    const manifest = images.map((image) => {
      if (image.file) {
        formData.set(`file:${image.id}`, image.file);
        return { kind: "new" as const, key: image.id };
      }
      return { kind: "existing" as const, url: image.url };
    });
    formData.set("imageManifest", JSON.stringify(manifest));

    startTransition(async () => {
      const result = await saveProjectAction(formData);
      if (result?.error) {
        setError(result.error);
        return;
      }

      setMessage(result?.success ?? "Project saved.");
      router.refresh();
    });
  }

  function handleDelete() {
    if (!project) {
      return;
    }

    startTransition(async () => {
      const result = await deleteProjectAction(project.id);
      if (result.error) {
        setError(result.error);
        setConfirmDelete(false);
        return;
      }

      router.push("/admin/projects");
      router.refresh();
    });
  }

  const heading = mode === "new" ? "New Project" : "Edit Project";
  const crumb = mode === "new" ? "Projects  /  New Project" : "Projects  /  Edit Project";
  const saveLabel = mode === "new" ? "Create project" : "Save changes";

  return (
    <main className="flex min-w-0 flex-col gap-6 overflow-x-hidden p-4 sm:p-6 lg:p-10">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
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
              Delete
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
      {message ? <p className="text-[14px] text-heading">{message}</p> : null}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <section className="flex min-w-0 flex-col gap-4 rounded-xl border border-border bg-surface p-6 lg:col-span-2">
          <Field label="Project Title">
            <input
              value={title}
              onChange={(event) => handleTitleChange(event.target.value)}
              className={inputClassName}
            />
          </Field>
          <Field label="Slug">
            <input
              value={slug}
              onChange={(event) => {
                setSlugTouched(true);
                setSlug(event.target.value);
              }}
              className={inputClassName}
            />
          </Field>
          <Field label="Short Description">
            <textarea
              value={shortDescription}
              onChange={(event) => setShortDescription(event.target.value)}
              className={`${inputClassName} h-24 resize-y p-3`}
            />
          </Field>
          <Field label="Content / Case Study">
            <textarea
              value={content}
              onChange={(event) => setContent(event.target.value)}
              className={`${inputClassName} h-[180px] resize-y p-3`}
            />
          </Field>
          <div className="flex w-full flex-col gap-2">
            <span className="text-[14px] font-medium leading-[1.5] text-heading">
              Tech Stack
            </span>
            <TechStackInput
              value={techStack}
              suggestions={skillNames}
              onChange={setTechStack}
            />
          </div>
          <Field label="Live Demo URL">
            <input
              value={liveDemoUrl}
              onChange={(event) => setLiveDemoUrl(event.target.value)}
              className={inputClassName}
            />
          </Field>
          <Field label="GitHub Repository URL">
            <input
              value={githubUrl}
              onChange={(event) => setGithubUrl(event.target.value)}
              className={inputClassName}
            />
          </Field>
        </section>

        <ProjectImagesPanel images={images} onChange={setImages} />
      </div>

      {confirmDelete && project ? (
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
              Delete <span className="font-medium text-heading">{project.title}</span>? This
              removes the project and its images.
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
