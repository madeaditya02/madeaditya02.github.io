"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { LuFileText, LuMenu } from "react-icons/lu";

const CV_URL =
  "https://drive.google.com/file/d/1nfG9XixRqRQDN0A1rYW63JE0o53gfXEU/view?usp=sharing";

const navItems = [
  { href: "/", label: "Home" },
  { href: "/#about", label: "About" },
  { href: "/projects", label: "Projects" },
  { href: "/experiences", label: "Experiences" },
] as const;

function isActiveItem(label: (typeof navItems)[number]["label"], pathname: string, hash: string) {
  if (label === "Home") {
    return pathname === "/" && hash !== "#about";
  }

  if (label === "About") {
    return pathname === "/" && hash === "#about";
  }

  if (label === "Projects") {
    return pathname === "/projects" || pathname.startsWith("/projects/");
  }

  return pathname === "/experiences" || pathname.startsWith("/experiences/");
}

export function PublicNavbar({ name }: { name: string }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [hash, setHash] = useState("");

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 0);
    onScroll();
    window.addEventListener("scroll", onScroll);
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const syncHash = () => setHash(window.location.hash);
    syncHash();
    window.addEventListener("hashchange", syncHash);
    return () => window.removeEventListener("hashchange", syncHash);
  }, [pathname]);

  return (
    <nav
      className={`fixed top-0 right-0 left-0 z-50 flex flex-wrap items-center justify-between bg-white sm:flex-nowrap sm:py-4 lg:py-5 ${
        scrolled || open ? "shadow-lg" : ""
      } ${open ? "show" : ""}`}
    >
      <h1 className="ml-4 text-xl font-bold text-heading lg:ml-12 lg:text-3xl">
        <Link href="/">{name}</Link>
      </h1>
      <button
        type="button"
        className="mr-1 p-3 text-heading hover:text-primary sm:hidden lg:mr-9"
        aria-label={open ? "Close menu" : "Open menu"}
        aria-expanded={open}
        onClick={() => setOpen((current) => !current)}
      >
        <LuMenu className="size-6" aria-hidden="true" />
      </button>
      <div className="nav-links w-full flex-col justify-center gap-x-4 gap-y-3 px-4 py-2 text-sm sm:w-auto sm:flex-row sm:items-center sm:py-0 lg:gap-x-6">
        {navItems.map((item) => {
          const active = isActiveItem(item.label, pathname, hash);

          return (
            <Link
              key={item.href}
              href={item.href}
              className={`rounded-sm ${
                active ? "font-medium text-primary" : "text-body hover:text-primary"
              }`}
              aria-current={active ? "page" : undefined}
              onClick={() => {
                setOpen(false);
                if (item.href === "/#about") {
                  setHash("#about");
                } else if (item.href === "/") {
                  setHash("");
                }
              }}
            >
              {item.label}
            </Link>
          );
        })}
      </div>
      <div className="nav-action w-full px-4 py-2 shadow-lg sm:w-auto sm:py-0 sm:shadow-none lg:pr-12">
        <a
          href={CV_URL}
          target="_blank"
          rel="noreferrer"
          className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-dark px-3 py-1.5 text-sm font-medium transition hover:bg-background-tertiary lg:px-4 lg:py-2 lg:text-base"
        >
          View CV
          <LuFileText className="size-5" aria-hidden="true" />
        </a>
      </div>
    </nav>
  );
}
