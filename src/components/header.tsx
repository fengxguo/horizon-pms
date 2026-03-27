"use client";

import { useState, useEffect, useRef } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Menu, User, Settings, LogOut, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import NotificationBell from "@/components/notification-bell";

interface HeaderUser {
  name: string;
  role: string;
  avatarUrl?: string | null;
}

interface HeaderProps {
  user: HeaderUser;
  onMobileMenuToggle: () => void;
}

/** Map pathnames to human-readable breadcrumb labels. */
const pageNames: Record<string, string> = {
  "/": "Dashboard",
  "/calendar": "Calendar",
  "/reservations": "Reservations",
  "/properties": "Properties",
  "/statements": "Statements",
  "/work-orders": "Work Orders",
  "/guests": "Guests",
  "/quotes": "Quotes",
  "/reports": "Reports",
  "/settings": "Settings",
  "/notifications": "Notifications",
  "/profile": "Profile",
};

function getBreadcrumbs(
  pathname: string
): { label: string; href: string | null }[] {
  const crumbs: { label: string; href: string | null }[] = [];

  if (pathname === "/") {
    crumbs.push({ label: "Dashboard", href: null });
    return crumbs;
  }

  const segments = pathname.split("/").filter(Boolean);
  let currentPath = "";

  for (let i = 0; i < segments.length; i++) {
    currentPath += `/${segments[i]}`;
    const isLast = i === segments.length - 1;
    const label =
      pageNames[currentPath] ||
      segments[i]
        .replace(/-/g, " ")
        .replace(/\b\w/g, (c) => c.toUpperCase());
    crumbs.push({ label, href: isLast ? null : currentPath });
  }

  return crumbs;
}

export default function Header({ user, onMobileMenuToggle }: HeaderProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const userMenuRef = useRef<HTMLDivElement>(null);
  const breadcrumbs = getBreadcrumbs(pathname);

  const initials = user.name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);

  // Close user menu on outside click
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (
        userMenuRef.current &&
        !userMenuRef.current.contains(e.target as Node)
      ) {
        setUserMenuOpen(false);
      }
    }
    if (userMenuOpen) {
      document.addEventListener("mousedown", handleClickOutside);
      return () =>
        document.removeEventListener("mousedown", handleClickOutside);
    }
  }, [userMenuOpen]);

  const handleLogout = async () => {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } catch {
      // continue to redirect even if the API call fails
    }
    router.push("/login");
  };

  return (
    <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-border/60 bg-white/80 px-4 backdrop-blur-xl supports-[backdrop-filter]:bg-white/60 lg:px-6">
      {/* Left side: hamburger + breadcrumbs */}
      <div className="flex items-center gap-3">
        <button
          onClick={onMobileMenuToggle}
          className="rounded-lg p-2 text-muted-foreground hover:bg-accent hover:text-accent-foreground transition-colors duration-200 lg:hidden"
          aria-label="Toggle sidebar"
        >
          <Menu className="h-5 w-5" />
        </button>

        <nav aria-label="Breadcrumb" className="flex items-center gap-1.5">
          {breadcrumbs.map((crumb, i) => (
            <div key={i} className="flex items-center gap-1.5">
              {i > 0 && (
                <span className="text-muted-foreground/40 text-sm">/</span>
              )}
              {crumb.href ? (
                <a
                  href={crumb.href}
                  className="text-sm text-muted-foreground hover:text-foreground transition-colors duration-200"
                >
                  {crumb.label}
                </a>
              ) : (
                <span className="text-sm font-medium text-foreground">
                  {crumb.label}
                </span>
              )}
            </div>
          ))}
        </nav>
      </div>

      {/* Right side: notifications + user avatar */}
      <div className="flex items-center gap-1.5">
        <NotificationBell />

        {/* User avatar dropdown */}
        <div className="relative" ref={userMenuRef}>
          <button
            onClick={() => setUserMenuOpen(!userMenuOpen)}
            className="flex items-center gap-2 rounded-lg px-2 py-1.5 hover:bg-accent transition-colors duration-200"
          >
            {user.avatarUrl ? (
              <img
                src={user.avatarUrl}
                alt={user.name}
                className="h-8 w-8 rounded-full object-cover ring-2 ring-border"
              />
            ) : (
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary text-xs font-semibold text-primary-foreground">
                {initials}
              </div>
            )}
            <span className="hidden text-sm font-medium md:inline-block">
              {user.name}
            </span>
          </button>

          {userMenuOpen && (
            <div className="absolute right-0 top-full z-50 mt-2 w-52 rounded-xl border border-border/60 bg-white py-1 shadow-xl animate-in fade-in slide-in-from-top-1 duration-150">
              <div className="border-b px-4 py-3">
                <p className="text-sm font-medium">{user.name}</p>
                <p className="text-xs text-muted-foreground">
                  {user.role.charAt(0) + user.role.slice(1).toLowerCase()}
                </p>
              </div>
              <div className="py-1">
                <a
                  href="/profile"
                  className="flex items-center gap-2.5 px-4 py-2 text-sm text-muted-foreground hover:bg-accent hover:text-accent-foreground transition-colors duration-200"
                  onClick={() => setUserMenuOpen(false)}
                >
                  <User className="h-4 w-4" />
                  Profile
                </a>
                <a
                  href="/settings"
                  className="flex items-center gap-2.5 px-4 py-2 text-sm text-muted-foreground hover:bg-accent hover:text-accent-foreground transition-colors duration-200"
                  onClick={() => setUserMenuOpen(false)}
                >
                  <Settings className="h-4 w-4" />
                  Settings
                </a>
              </div>
              <div className="border-t py-1">
                <button
                  onClick={handleLogout}
                  className="flex w-full items-center gap-2.5 px-4 py-2 text-sm text-destructive hover:bg-red-50 transition-colors duration-200"
                >
                  <LogOut className="h-4 w-4" />
                  Logout
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
