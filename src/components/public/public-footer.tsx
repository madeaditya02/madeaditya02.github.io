import Link from "next/link";

const footerItems = [
  { href: "/#hero", label: "Home" },
  { href: "/#about", label: "About" },
  { href: "/#skills", label: "Skills" },
  { href: "/#projects", label: "Projects" },
  { href: "/#experiences", label: "Experiences" },
  { href: "/#contact", label: "Contact" },
];

export function PublicFooter({ name }: { name: string }) {
  return (
    <footer className="mt-20 flex items-center justify-between bg-background-secondary p-8">
      <p className="mx-auto text-body sm:m-0">
        &copy; 2026 {name}. All rights reserved.
      </p>
      <div className="hidden items-center gap-4 text-sm lg:flex">
        {footerItems.map((item) => (
          <Link key={item.href} href={item.href} className="text-body hover:text-primary">
            {item.label}
          </Link>
        ))}
      </div>
    </footer>
  );
}
