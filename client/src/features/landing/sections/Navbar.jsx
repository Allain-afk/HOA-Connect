import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Menu, X } from "lucide-react";
import { cn } from "../../../lib/utils";
import { Brand } from "../../../components/public/Brand";
import { buttonStyles, container, focusRing } from "../../../components/public/styles";
import { NAV_LINKS } from "../content";

/** Which in-page section is currently under the header. */
function useActiveSection() {
  const [active, setActive] = useState("");

  useEffect(() => {
    const update = () => {
      let current = "";
      for (const { href } of NAV_LINKS) {
        const top = document.querySelector(href)?.getBoundingClientRect().top;
        if (top !== undefined && top <= window.innerHeight * 0.35) current = href;
      }
      setActive(current);
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, []);

  return active;
}

export function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const toggleRef = useRef(null);
  const active = useActiveSection();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!open) return undefined;
    const onKeyDown = (event) => {
      if (event.key !== "Escape") return;
      setOpen(false);
      toggleRef.current?.focus();
    };
    const desktop = window.matchMedia("(min-width: 768px)");
    const onResize = (event) => event.matches && setOpen(false);
    window.addEventListener("keydown", onKeyDown);
    desktop.addEventListener("change", onResize);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      desktop.removeEventListener("change", onResize);
    };
  }, [open]);

  return (
    <header
      className={cn(
        "sticky top-0 z-40 border-b backdrop-blur-md transition-colors duration-200",
        scrolled || open ? "border-slate-200 bg-white/90" : "border-transparent bg-white/70"
      )}
    >
      <div className={cn(container, "flex h-16 items-center justify-between gap-4")}>
        <a href="#top" className={cn("rounded-lg", focusRing)}>
          <Brand />
        </a>

        <nav aria-label="Main" className="hidden items-center gap-1 md:flex">
          {NAV_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              aria-current={active === link.href ? "location" : undefined}
              className={cn(
                "rounded-md px-3 py-2 text-sm font-medium transition-colors",
                focusRing,
                active === link.href
                  ? "bg-slate-100 text-slate-900"
                  : "text-slate-600 hover:text-slate-900"
              )}
            >
              {link.label}
            </a>
          ))}
        </nav>

        <div className="hidden items-center gap-2 md:flex">
          <Link to="/login" className={buttonStyles({ variant: "ghost", size: "sm" })}>Sign in</Link>
          <Link to="/login" className={buttonStyles({ size: "sm" })}>Get started</Link>
        </div>

        <button
          ref={toggleRef}
          type="button"
          className={cn("-mr-2 flex h-11 w-11 items-center justify-center rounded-lg text-slate-900 md:hidden", focusRing)}
          onClick={() => setOpen((value) => !value)}
          aria-label={open ? "Close menu" : "Open menu"}
          aria-expanded={open}
          aria-controls="mobile-menu"
        >
          {open ? <X className="h-5 w-5" aria-hidden /> : <Menu className="h-5 w-5" aria-hidden />}
        </button>
      </div>

      <div id="mobile-menu" hidden={!open} className="max-h-[calc(100dvh-4rem)] overflow-y-auto border-t border-slate-200 bg-white md:hidden">
        <nav aria-label="Mobile" className={cn(container, "flex flex-col py-3")}>
          {NAV_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              onClick={() => setOpen(false)}
              className={cn("rounded-md py-3 text-base font-medium text-slate-900", focusRing)}
            >
              {link.label}
            </a>
          ))}
          <div className="mt-2 grid grid-cols-2 gap-3 border-t border-slate-200 py-3">
            <Link to="/login" className={buttonStyles({ variant: "secondary" })}>Sign in</Link>
            <Link to="/login" className={buttonStyles()}>Get started</Link>
          </div>
        </nav>
      </div>
    </header>
  );
}
