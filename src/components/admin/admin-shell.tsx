"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { LuMenu, LuX } from "react-icons/lu";
import { logoutAction } from "@/app/admin/actions";

const navItems = [
  { href: "/admin", label: "Profile" },
  { href: "/admin/projects", label: "Projects" },
  { href: "/admin/experiences", label: "Experiences" },
];

function SidebarContent({
  pathname,
  onNavigate,
  onClose,
}: {
  pathname: string;
  onNavigate?: () => void;
  onClose?: () => void;
}) {
  return (
    <>
      <div className="flex items-center justify-between gap-3">
        <p className="text-[20px] font-bold leading-[1.3] text-heading">Made Aditya</p>
        {onClose ? (
          <button
            type="button"
            onClick={onClose}
            className="flex size-8 items-center justify-center rounded-md text-[20px] leading-none text-body hover:bg-surface-tertiary hover:text-heading"
            aria-label="Close menu"
          >
            <LuX className="size-5" aria-hidden="true" />
          </button>
        ) : null}
      </div>
      <nav className="flex flex-col gap-2">
        {navItems.map((item) => {
          const active =
            item.href === "/admin"
              ? pathname === "/admin"
              : pathname.startsWith(item.href);

          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={onNavigate}
              className={`rounded-md px-3 py-2.5 text-[14px] font-medium leading-[1.4] ${
                active
                  ? "bg-surface-secondary text-primary"
                  : "bg-surface text-body hover:bg-surface-tertiary"
              }`}
            >
              {item.label}
            </Link>
          );
        })}
      </nav>
      <div className="flex-1" />
      <div className="flex flex-col gap-2">
        <a href="/" className="text-sm leading-[1.6] w-full rounded-md px-3 py-2.5 text-body hover:bg-surface-tertiary hover:text-heading">
          Public Site
        </a>
        <form action={logoutAction}>
          <button
            type="submit"
            className="w-full rounded-md px-3 py-2.5 text-left text-[14px] font-medium leading-[1.4] text-body hover:bg-surface-tertiary hover:text-heading"
          >
            Sign out
          </button>
        </form>
      </div>
      {/* <p className="text-[14px] leading-[1.6] text-body">Owner session</p> */}
    </>
  );
}

export function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!menuOpen) {
      return;
    }

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMenuOpen(false);
      }
    };

    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKeyDown);

    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [menuOpen]);

  if (pathname === "/admin/login") {
    return children;
  }

  return (
    <div className="flex min-h-screen bg-surface-tertiary">
      <aside className="sticky top-0 hidden h-screen w-[240px] shrink-0 flex-col gap-6 border-r border-border bg-surface p-6 lg:flex">
        <SidebarContent pathname={pathname} />
      </aside>

      <button
        type="button"
        onClick={() => setMenuOpen(true)}
        className="fixed left-3 top-3 z-30 flex size-10 items-center justify-center rounded-md border border-border bg-surface text-[18px] text-heading shadow-sm lg:hidden"
        aria-label="Open menu"
        aria-expanded={menuOpen}
      >
        <LuMenu className="size-[18px]" aria-hidden="true" />
      </button>

      <div
        className={`fixed inset-0 z-40 lg:hidden ${
          menuOpen ? "pointer-events-auto" : "pointer-events-none"
        }`}
      >
        <button
          type="button"
          aria-label="Close menu"
          onClick={() => setMenuOpen(false)}
          className={`absolute inset-0 bg-overlay/40 transition-opacity duration-200 ${
            menuOpen ? "opacity-100" : "opacity-0"
          }`}
        />
        <aside
          className={`absolute inset-y-0 left-0 flex w-[240px] flex-col gap-6 border-r border-border bg-surface p-6 shadow-modal transition-transform duration-200 ${
            menuOpen ? "translate-x-0" : "-translate-x-full"
          }`}
        >
          <SidebarContent
            pathname={pathname}
            onNavigate={() => setMenuOpen(false)}
            onClose={() => setMenuOpen(false)}
          />
        </aside>
      </div>

      <div className="min-w-0 flex-1 pt-14 lg:pt-0">{children}</div>
    </div>
  );
}
