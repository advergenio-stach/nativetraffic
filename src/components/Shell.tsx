"use client";
import { ChevronLeft, ChevronRight, House, LogOut, Menu, Search, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useId, useState } from "react";
import { PlatformLogo } from "./PlatformLogo";
import { CommandMenu } from "./CommandMenu";
import { SECTIONS, isOn, whereAmI, type Leaf } from "./nav";

/** Open alerts of the Sentinela, refreshed when the page changes and every 5 minutes. */
function useAlerts(path: string) {
  const [open, setOpen] = useState(0);
  const login = path.startsWith("/login");
  useEffect(() => {
    if (login) return;
    const load = () =>
      fetch("/api/sentinela?count=1")
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => d && setOpen(d.open))
        .catch(() => {});
    load();
    const t = setInterval(load, 5 * 60_000);
    window.addEventListener("sentinela", load);
    return () => {
      clearInterval(t);
      window.removeEventListener("sentinela", load);
    };
  }, [path, login]);
  return open;
}

function useUser() {
  const [user, setUser] = useState<string | null>(null);
  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => setUser(d?.user ?? null))
      .catch(() => {});
  }, []);
  return user;
}

/** "ana.silva@x.com" → "Ana" */
const firstName = (u: string) => {
  const n = u.split("@")[0].split(/[._\-\d]+/).filter(Boolean)[0] ?? u;
  return n[0].toUpperCase() + n.slice(1);
};

export function Mark({ size = 30 }: { size?: number }) {
  // One id per copy: a gradient defined inside a hidden menu does not paint the visible one.
  const id = useId();
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#f4f2ff" />
          <stop offset="1" stopColor="#7f74cf" />
        </linearGradient>
      </defs>
      <path d="M4 26V9.5A3.5 3.5 0 0110.2 7.3L20 19V6h8v16.5a3.5 3.5 0 01-6.2 2.2L12 13v13z" fill={`url(#${id})`} />
    </svg>
  );
}

function NavLink({ item, path, alerts, slim }: { item: Leaf; path: string; alerts: number; slim: boolean }) {
  const on = isOn(item.href, path);
  const badge = item.href === "/sentinela" && alerts > 0;
  return (
    <Link
      href={item.href}
      aria-current={on ? "page" : undefined}
      aria-label={badge ? `${item.label}, ${alerts} alertas abertos` : item.label}
      title={slim ? item.label : undefined}
      className={`relative flex h-10 items-center gap-3 rounded-xl border text-sm transition-colors ${slim ? "justify-center" : "px-3"} ${
        on
          ? "border-white/10 bg-[radial-gradient(120%_160%_at_85%_0%,rgb(255_255_255/0.14),rgb(255_255_255/0.03)_60%)] text-zinc-100"
          : "border-transparent text-muted hover:bg-white/[0.03] hover:text-zinc-100"
      }`}
    >
      {item.logo ? <PlatformLogo id={item.logo} size={18} /> : <item.icon size={18} strokeWidth={1.6} className="shrink-0" aria-hidden />}
      {!slim && <span className="truncate">{item.label}</span>}
      {badge &&
        (slim ? (
          <span className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-bad" />
        ) : (
          <span className="ml-auto rounded-md bg-bad/15 px-1.5 py-0.5 text-[11px] leading-none text-bad">{alerts}</span>
        ))}
      {on && !slim && <span className={`h-4 w-0.5 rounded-full bg-zinc-100 ${badge ? "" : "ml-auto"}`} />}
    </Link>
  );
}

function NavBody({ path, user, alerts, slim }: { path: string; user: string | null; alerts: number; slim: boolean }) {
  const logout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    window.location.href = "/login";
  };
  return (
    <>
      {!slim && (
        <div className="mb-5 border-y border-line px-2 py-5">
          <div className="text-xl font-medium leading-snug tracking-tight">
            {user ? (
              <>
                Bem-vindo
                <br />
                de volta, {firstName(user)}
              </>
            ) : (
              <>
                Bem-vindo
                <br />
                de volta
              </>
            )}
          </div>
        </div>
      )}
      <nav aria-label="Páginas" className={`-mx-1 flex-1 overflow-y-auto px-1 ${slim ? "space-y-3" : "space-y-5"}`}>
        {SECTIONS.map((s) => (
          <div key={s.label}>
            {!slim && <div className="mb-1.5 px-2 text-xs text-faint">{s.label}</div>}
            <div className="space-y-1">
              {s.items.map((i) => (
                <NavLink key={i.href} item={i} path={path} alerts={alerts} slim={slim} />
              ))}
            </div>
          </div>
        ))}
      </nav>
      <button
        type="button"
        onClick={logout}
        title={user ? `Sair de ${user}` : "Sair"}
        aria-label="Sair"
        className={`mt-3 flex h-10 items-center gap-3 rounded-xl text-sm text-muted transition-colors hover:bg-white/[0.03] hover:text-zinc-100 ${slim ? "justify-center" : "px-3"}`}
      >
        <LogOut size={18} strokeWidth={1.6} aria-hidden />
        {!slim && "Sair"}
      </button>
    </>
  );
}

const iconBtn = "flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-line bg-white/[0.02] text-zinc-300 transition-colors hover:bg-panel2 hover:text-zinc-100";

/** Menu, top bar and page search around every screen except the login. */
export function Shell({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const user = useUser();
  const alerts = useAlerts(path);
  const [drawer, setDrawer] = useState(false);
  const [slim, setSlim] = useState(false);
  const [search, setSearch] = useState(false);

  useEffect(() => {
    try {
      setSlim(localStorage.getItem("nt_menu") === "slim");
    } catch {}
  }, []);
  const toggle = () => {
    setSlim(!slim);
    try {
      localStorage.setItem("nt_menu", slim ? "full" : "slim");
    } catch {}
  };
  useEffect(() => setDrawer(false), [path]);
  useEffect(() => {
    if (!drawer) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setDrawer(false);
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [drawer]);

  if (path.startsWith("/login")) return <main>{children}</main>;
  const here = whereAmI(path);
  const brand = (
    <div className="flex min-w-0 items-center gap-3">
      <Mark />
      <div className="min-w-0">
        <div className="text-[15px] font-medium leading-tight">nativetraffic</div>
        <div className="text-xs text-faint">CRM de tráfego</div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen md:flex">
      <aside
        className={`sticky top-0 hidden h-screen shrink-0 flex-col border-r border-line bg-black/20 py-5 transition-[width] duration-200 md:flex ${slim ? "w-[76px] px-3" : "w-[264px] px-5"}`}
      >
        <div className={`mb-5 flex items-center ${slim ? "flex-col gap-4" : "justify-between gap-2"}`}>
          {slim ? <Mark /> : brand}
          <button type="button" onClick={toggle} className={iconBtn} aria-label={slim ? "Expandir menu" : "Recolher menu"} aria-expanded={!slim}>
            {slim ? <ChevronRight size={17} /> : <ChevronLeft size={17} />}
          </button>
        </div>
        <NavBody path={path} user={user} alerts={alerts} slim={slim} />
      </aside>

      {drawer && (
        <div className="fixed inset-0 z-50 md:hidden" role="dialog" aria-modal="true" aria-label="Menu">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setDrawer(false)} />
          <aside className="absolute inset-y-0 left-0 flex w-[300px] max-w-[86vw] flex-col border-r border-line bg-panel px-5 py-5">
            <div className="mb-5 flex items-center justify-between">
              {brand}
              <button type="button" onClick={() => setDrawer(false)} aria-label="Fechar menu" className={iconBtn}>
                <X size={17} />
              </button>
            </div>
            <NavBody path={path} user={user} alerts={alerts} slim={false} />
          </aside>
        </div>
      )}

      <div className="min-w-0 flex-1">
        <header className="sticky top-0 z-40 flex h-16 items-center gap-3 border-b border-line bg-bg/80 px-4 backdrop-blur-md md:px-8">
          <button type="button" onClick={() => setDrawer(true)} aria-label="Abrir menu" className={`${iconBtn} md:hidden`}>
            <Menu size={18} />
          </button>
          <div className="flex min-w-0 items-center gap-2.5 text-sm">
            <Link href="/" aria-label="Dashboard" className="hidden text-muted hover:text-zinc-100 md:block">
              <House size={18} strokeWidth={1.6} />
            </Link>
            {here && (
              <>
                <span className="hidden text-muted md:inline">{here.section}</span>
                <span className="hidden text-faint md:inline">/</span>
                <span className="truncate text-zinc-100">{here.page}</span>
              </>
            )}
          </div>
          <button
            type="button"
            onClick={() => setSearch(true)}
            aria-label="Ir para uma página"
            className="ml-auto flex h-9 items-center gap-2.5 rounded-lg border border-line bg-white/[0.02] px-3 text-sm text-faint transition-colors hover:border-[#2c2e3b] hover:text-zinc-300 md:w-60"
          >
            <Search size={16} aria-hidden />
            <span className="hidden md:inline">Ir para…</span>
            <kbd className="ml-auto hidden font-sans text-xs md:inline">⌘K</kbd>
          </button>
        </header>
        <main className="px-4 py-8 md:px-8">
          <div className="mx-auto max-w-[1500px]">{children}</div>
        </main>
      </div>
      <CommandMenu open={search} setOpen={setSearch} />
    </div>
  );
}
