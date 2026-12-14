import { Link, useRouterState } from "@tanstack/react-router";
import { Image as ImageIcon, LayoutGrid, Search, Upload, User } from "lucide-react";
import { useEffect, type ReactNode } from "react";

import logo from "@/assets/sisdb-logo.png.asset.json";
import { useMe } from "@/hooks/use-me";
import { initialOf } from "@/lib/store";
import {
  PREFERENCE_OPTIONS,
  preferenceAttribute,
  preferenceAttributeValue,
} from "@/lib/store-rules";
import { cn } from "@/lib/utils";

const NAV = [
  { to: "/", label: "Apps", icon: LayoutGrid },
  { to: "/pesquisa", label: "Pesquisa", icon: Search },
  { to: "/publicar", label: "Publicar", icon: Upload },
  { to: "/configuracoes", label: "Você", icon: User },
] as const;

export function AppShell({ children }: { children: ReactNode }) {
  const me = useMe();
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const isActive = (to: string) => {
    if (to === "/") return pathname === "/";
    return pathname.startsWith(to) || (to === "/configuracoes" && pathname.startsWith("/ajustes"));
  };

  const prefs = me.preferences;
  useEffect(() => {
    const root = document.documentElement;
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const applyTheme = () => {
      const dark = prefs.themeMode === "dark" || (prefs.themeMode === "system" && media.matches);
      root.classList.toggle("dark", dark);
      root.dataset.themeMode = prefs.themeMode;
      root.style.colorScheme = dark ? "dark" : "light";
    };
    applyTheme();
    if (prefs.themeMode === "system") media.addEventListener("change", applyTheme);
    for (const option of PREFERENCE_OPTIONS) {
      root.setAttribute(preferenceAttribute(option.id), preferenceAttributeValue(prefs[option.id]));
    }
    return () => {
      media.removeEventListener("change", applyTheme);
      for (const option of PREFERENCE_OPTIONS) root.removeAttribute(preferenceAttribute(option.id));
    };
  }, [prefs]);

  return (
    <div className="min-h-screen">
      <header
        className={cn(
          "top-bar z-40 border-b border-border/60 bg-background/95 backdrop-blur",
          prefs.headerSticky && "sticky top-0",
        )}
      >
        <div className="mx-auto flex h-16 max-w-3xl items-center gap-3 px-4">
          {prefs.headerLogo && (
            <Link preload="render" to="/" className="flex shrink-0 items-center gap-2">
              <img src={logo.url} alt="Sisdb Store" width={32} height={32} className="h-8 w-8 rounded-lg" />
              <span className="hidden font-heading text-base font-bold sm:inline">
                Sisdb <span className="text-primary">Store</span>
              </span>
            </Link>
          )}
          {prefs.headerSearch && pathname !== "/pesquisa" && (
            <Link preload="render" to="/pesquisa" className="flex h-11 min-w-0 flex-1 items-center gap-2 rounded-full bg-secondary px-4 text-sm text-muted-foreground transition-colors hover:bg-accent">
              <Search className="h-4 w-4 shrink-0" />
              <span className="truncate">Pesquisar apps</span>
            </Link>
          )}
          <nav className="ml-auto hidden items-center gap-1 sm:flex">
            {NAV.slice(0, 3).map((item) => (
              <Link preload="render" key={item.to} to={item.to} className={cn(
                "flex items-center gap-2 rounded-full px-3 py-2 text-sm font-medium transition-colors",
                isActive(item.to) ? "bg-primary/10 text-primary" : "text-muted-foreground hover:bg-accent hover:text-foreground",
              )}>
                <item.icon className="h-4 w-4" />{item.label}
              </Link>
            ))}
          </nav>
          {prefs.headerAvatar && (
            <Link preload="render" to="/configuracoes" aria-label="Seu perfil" className="avatar ml-auto flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary/15 text-sm font-semibold text-primary sm:ml-0">
              {initialOf(me.displayName)}
            </Link>
          )}
        </div>
      </header>

      <main className="mx-auto w-full max-w-3xl px-4 pt-4 pb-28 sm:pb-10">
        <div key={pathname} className={cn("page-enter", prefs.animations && prefs.pageTransition !== "nenhuma" && "page-enter-active")}>
          {children}
        </div>
      </main>

      {prefs.navStyle === "galeria" ? (
        <nav aria-label="Navegação estilo galeria" className="bottom-nav gallery-bottom-nav fixed inset-x-0 bottom-0 z-40 sm:hidden">
          <div className="gallery-nav-layout mx-auto flex max-w-3xl items-center justify-center gap-3 px-3 pb-3 pt-2">
            <div className="gallery-nav-capsule flex min-w-0 flex-1 items-center justify-around">
              <Link preload="render" to="/" aria-current={isActive("/") ? "page" : undefined} className={cn("gallery-nav-tab", isActive("/") && "gallery-nav-tab-active")}>
                <LayoutGrid className="h-5 w-5" /><span>Apps</span>
              </Link>
              <Link preload="render" to="/publicar" aria-current={pathname === "/publicar" ? "page" : undefined} className={cn("gallery-nav-tab", pathname === "/publicar" && "gallery-nav-tab-active")}>
                <Upload className="h-5 w-5" /><span>Publicar</span>
              </Link>
              <Link preload="render" to="/configuracoes" aria-current={isActive("/configuracoes") ? "page" : undefined} className={cn("gallery-nav-tab", isActive("/configuracoes") && "gallery-nav-tab-active")}>
                <User className="h-5 w-5" /><span>Você</span>
              </Link>
            </div>
            <Link preload="render" to="/pesquisa" aria-label="Pesquisa" className="gallery-search-button">
              <Search className="h-6 w-6" />
            </Link>
          </div>
        </nav>
      ) : (
        <nav className={cn("bottom-nav fixed inset-x-0 bottom-0 z-40 border-t border-border/60 bg-background/95 backdrop-blur sm:hidden", prefs.navStyle === "compacta" && "nav-compact")}>
          <div className="mx-auto flex max-w-3xl">
            {NAV.map((item) => {
              const active = isActive(item.to);
              return (
                <Link preload="render" key={item.to} to={item.to} aria-current={active ? "page" : undefined} className={cn(
                  "nav-item group flex flex-1 flex-col items-center gap-1 pt-3 pb-2.5 text-[11px] font-medium transition-colors duration-200",
                  active ? "text-primary" : "text-muted-foreground",
                )}>
                  <span className="relative flex h-8 w-16 items-center justify-center">
                    <span aria-hidden className={cn(
                      "nav-pill absolute inset-0 rounded-full bg-primary/20 transition-[transform,opacity] duration-300 ease-out group-active:bg-primary/30", prefs.navAnimation === "pulso" && "nav-pill-pulse", prefs.navAnimation === "nenhuma" && "nav-pill-static",
                      active ? "scale-x-100 opacity-100" : "scale-x-0 opacity-0 group-active:scale-x-75 group-active:opacity-100",
                    )} />
                    <item.icon className={cn("relative h-5 w-5 transition-transform duration-200 group-active:scale-90", active && "scale-110")} strokeWidth={active ? 2.5 : 2} />
                  </span>
                  <span className="nav-label">{item.label}</span>
                </Link>
              );
            })}
          </div>
        </nav>
      )}
    </div>
  );
}
