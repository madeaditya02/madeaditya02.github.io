"use client";

import { useActionState, useEffect, useMemo, useState, useTransition } from "react";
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
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { LuGripVertical, LuX } from "react-icons/lu";
import {
  addSkillAction,
  deleteSkillAction,
  removeProfilePhotoAction,
  replaceProfilePhotoAction,
  saveProfileAction,
  type ActionState,
} from "@/app/admin/actions";
import type { Profile, Skill } from "@/db/schema";

const initialState: ActionState = {};

function Field({
  label,
  name,
  defaultValue,
  type = "text",
}: {
  label: string;
  name: string;
  defaultValue?: string | null;
  type?: string;
}) {
  return (
    <label className="flex w-full flex-col gap-2">
      <span className="text-[14px] font-medium leading-[1.5] text-heading">{label}</span>
      <input
        type={type}
        name={name}
        defaultValue={defaultValue ?? ""}
        className="w-full rounded-md border border-border bg-surface px-3 py-2.5 text-[14px] leading-[1.5] text-heading outline-none focus:border-primary"
      />
    </label>
  );
}

function SortableSkillCard({
  skill,
  onDelete,
}: {
  skill: Skill;
  onDelete: (id: string) => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } =
    useSortable({ id: skill.id });

  return (
    <article
      ref={setNodeRef}
      style={{
        transform: CSS.Transform.toString(transform),
        transition,
      }}
      className={`flex min-w-0 w-full flex-col items-center gap-2 rounded-lg border px-2 pb-3 pt-2 ${
        isDragging ? "border-[#cbd5e1] bg-[#f8fafc]" : "border-border bg-surface"
      }`}
    >
      <div className="flex w-full items-center justify-between">
        <button
          type="button"
          className="flex size-6 cursor-grab items-center justify-center text-[#545F73] opacity-70 active:cursor-grabbing"
          aria-label={`Reorder ${skill.name}`}
          {...attributes}
          {...listeners}
        >
          <LuGripVertical className="size-[15px]" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={() => onDelete(skill.id)}
          className="text-[12px] font-medium leading-[1.5] text-border-strong hover:text-danger-text"
          aria-label={`Delete ${skill.name}`}
        >
          <LuX className="size-3" aria-hidden="true" />
        </button>
      </div>
      <div className="flex size-10 items-center justify-center overflow-hidden rounded-md border border-border bg-surface-tertiary">
        {skill.iconUrl ? (
          <img src={skill.iconUrl} alt="" className="max-h-8 max-w-8 object-contain" />
        ) : null}
      </div>
      <p className="text-[14px] font-medium leading-[1.5] text-heading">{skill.name}</p>
    </article>
  );
}

export function ProfileEditor({
  profile,
  skills,
}: {
  profile: Profile | null;
  skills: Skill[];
}) {
  const [saveState, saveAction, savePending] = useActionState(
    saveProfileAction,
    initialState,
  );
  const [skillState, addSkill, addPending] = useActionState(addSkillAction, initialState);
  const [items, setItems] = useState(skills);
  const [showAddSkill, setShowAddSkill] = useState(false);
  const [isPending, startTransition] = useTransition();
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
  );
  const skillIds = useMemo(() => items.map((item) => item.id), [items]);

  useEffect(() => {
    setItems((current) => {
      const incomingById = new Map(skills.map((skill) => [skill.id, skill]));
      const currentIds = current.map((item) => item.id);
      const sameSet =
        currentIds.length === skills.length &&
        currentIds.every((id) => incomingById.has(id));

      if (!sameSet) {
        return skills;
      }

      return currentIds.map((id) => incomingById.get(id)!);
    });
  }, [skills]);

  useEffect(() => {
    if (skillState.success) {
      setShowAddSkill(false);
    }
  }, [skillState.success]);

  useEffect(() => {
    if (!showAddSkill) {
      return;
    }

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setShowAddSkill(false);
      }
    };

    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKeyDown);

    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [showAddSkill]);

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    if (!over || active.id === over.id) {
      return;
    }

    const oldIndex = items.findIndex((item) => item.id === active.id);
    const newIndex = items.findIndex((item) => item.id === over.id);
    setItems(arrayMove(items, oldIndex, newIndex));
  }

  function handleDelete(id: string) {
    setItems((current) => current.filter((item) => item.id !== id));
    startTransition(async () => {
      await deleteSkillAction(id);
    });
  }

  return (
    <main className="flex flex-col gap-6 p-4 sm:p-6 lg:p-10">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 flex-1 flex-col gap-2">
          <h1 className="text-[30px] font-bold leading-[1.3] text-heading">Profile</h1>
          <p className="text-[16px] leading-[1.5] text-body">
            Manage the bio, skills, and contact details shown on your public portfolio.
          </p>
        </div>
        <div className="flex flex-wrap items-start gap-2">
          <a
            href="/"
            className="rounded-md border border-border bg-surface px-4 py-2 text-[14px] font-medium leading-[1.5] text-heading hover:bg-surface-tertiary"
          >
            View live site ↗
          </a>
          <button
            type="submit"
            form="profile-form"
            disabled={savePending}
            className="rounded-md bg-primary px-4 py-2 text-[14px] font-medium leading-[1.5] text-on-primary hover:bg-primary-hover active:bg-primary-active disabled:opacity-40"
          >
            {savePending ? "Saving..." : "Save changes"}
          </button>
        </div>
      </header>

      <div className="flex flex-col items-stretch gap-6 lg:flex-row lg:items-start">
        <div className="flex min-w-0 flex-1 flex-col gap-6 rounded-lg border border-border bg-surface p-4 sm:p-6">
          <form id="profile-form" action={saveAction} className="flex flex-col gap-6">
            {items.map((skill) => (
              <input key={skill.id} type="hidden" name="skillIds" value={skill.id} />
            ))}
            <h2 className="text-[20px] font-bold leading-[1.3] text-heading">Hero & Identity</h2>
            <Field label="Display Name" name="nama" defaultValue={profile?.nama} />
            <Field label="Role / Headline" name="role" defaultValue={profile?.role} />
            <label className="flex w-full flex-col gap-2">
              <span className="text-[14px] font-medium leading-[1.5] text-heading">
                Short Intro
              </span>
              <textarea
                name="intro"
                defaultValue={profile?.intro ?? ""}
                className="h-24 w-full resize-none rounded-md border border-border bg-surface p-3 text-[14px] leading-[1.5] text-heading outline-none focus:border-primary"
              />
            </label>

            <h2 className="text-[20px] font-bold leading-[1.3] text-heading">About Me</h2>
            <textarea
              name="about"
              defaultValue={profile?.about ?? ""}
              className="h-40 w-full resize-none rounded-md border border-border bg-surface p-3 text-[14px] leading-[1.5] text-heading outline-none focus:border-primary"
            />

            <h2 className="text-[20px] font-bold leading-[1.3] text-heading">My Skills</h2>
            <DndContext
              id="profile-skills"
              sensors={sensors}
              collisionDetection={closestCenter}
              onDragEnd={handleDragEnd}
            >
              <SortableContext items={skillIds} strategy={rectSortingStrategy}>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                  {items.map((skill) => (
                    <SortableSkillCard
                      key={skill.id}
                      skill={skill}
                      onDelete={handleDelete}
                    />
                  ))}
                  <button
                    type="button"
                    onClick={() => setShowAddSkill(true)}
                    className="flex min-h-[108px] w-full items-center justify-center rounded-lg border border-dashed border-border bg-surface px-2 py-3 text-[14px] font-medium leading-[1.5] text-primary"
                  >
                    + Add skill
                  </button>
                </div>
              </SortableContext>
            </DndContext>

            <h2 className="text-[20px] font-bold leading-[1.3] text-heading">
              Contact & Links
            </h2>
            <Field label="Email" name="email" type="email" defaultValue={profile?.email} />
            <Field label="Phone" name="phone" defaultValue={profile?.phone} />
            <Field label="GitHub URL" name="githubUrl" defaultValue={profile?.githubUrl} />
            <Field
              label="LinkedIn Name"
              name="linkedinName"
              defaultValue={profile?.linkedinName}
            />
            <Field
              label="LinkedIn URL"
              name="linkedinUrl"
              defaultValue={profile?.linkedinUrl}
            />
            {saveState.error ? (
              <p className="text-[14px] text-danger-text">{saveState.error}</p>
            ) : null}
            {saveState.success ? (
              <p className="text-[14px] text-heading">{saveState.success}</p>
            ) : null}
            {isPending ? <p className="text-[14px] text-body">Updating skills...</p> : null}
          </form>

        </div>

        <aside className="flex w-full shrink-0 flex-col items-center gap-4 rounded-lg border border-border bg-surface p-4 sm:p-6 lg:w-[360px]">
          <h2 className="w-full text-[20px] font-bold leading-[1.3] text-heading">
            Profile Photo
          </h2>
          {profile?.photoUrl ? (
            <img
              src={profile.photoUrl}
              alt="Profile photo"
              width={180}
              height={180}
              className="size-[180px] rounded-full object-cover"
            />
          ) : (
            <img
              src="/icons/profile-photo-placeholder.svg"
              alt=""
              width={180}
              height={180}
            />
          )}
          <form action={replaceProfilePhotoAction}>
            <label className="inline-flex cursor-pointer rounded-md bg-primary px-4 py-2 text-[14px] font-medium leading-[1.5] text-on-primary hover:bg-primary-hover">
              Replace photo
              <input
                type="file"
                name="photo"
                accept="image/png,image/jpeg,image/webp,image/gif"
                className="sr-only"
                onChange={(event) => event.currentTarget.form?.requestSubmit()}
              />
            </label>
          </form>
          {/* <form action={removeProfilePhotoAction}>
            <button
              type="submit"
              className="px-3 py-2 text-[14px] font-medium leading-[1.5] text-danger-text"
            >
              Remove
            </button>
          </form> */}
        </aside>
      </div>

      {showAddSkill ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <button
            type="button"
            aria-label="Close add skill dialog"
            className="absolute inset-0 bg-overlay/40"
            onClick={() => setShowAddSkill(false)}
          />
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="add-skill-title"
            className="relative z-10 flex w-full max-w-[408px] flex-col gap-4 rounded-lg border border-border bg-surface p-6 shadow-modal"
          >
            <h2
              id="add-skill-title"
              className="text-[20px] font-bold leading-[1.3] text-heading"
            >
              Add skill
            </h2>
            <form action={addSkill} className="flex flex-col gap-4">
              <Field label="Skill Name" name="name" />
              <label className="flex flex-col gap-2">
                <span className="text-[14px] font-medium leading-[1.5] text-heading">
                  Skill icon
                </span>
                <input
                  type="file"
                  name="icon"
                  accept="image/png,image/jpeg,image/webp,image/gif,image/svg+xml"
                  className="text-[14px] text-body"
                />
              </label>
              {skillState.error ? (
                <p className="text-[14px] text-danger-text">{skillState.error}</p>
              ) : null}
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddSkill(false)}
                  className="rounded-md border border-border bg-surface px-4 py-2 text-[14px] font-medium text-heading"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={addPending}
                  className="rounded-md bg-primary px-4 py-2 text-[14px] font-medium text-on-primary disabled:opacity-40"
                >
                  {addPending ? "Adding..." : "Add skill"}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </main>
  );
}
