"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";

type UserRole = "ADMIN" | "DEVELOPER" | "EDITOR" | "USER";

interface UserProfileResponse {
  tagId: string;
  email: string;
  role: UserRole;
  createdAt: string;
  titleName: string | null;
}

interface NavItem {
  name: string;
  href: string;
  exact: boolean;
  badge: string;
  allowedRoles: UserRole[];
}

const ALL_STAFF_ROLES: UserRole[] = ["ADMIN", "DEVELOPER", "EDITOR"];
const ADMIN_ONLY_ROLE: UserRole[] = ["ADMIN"];

const NAV_ITEMS: NavItem[] = [
  {
    name: "Overview",
    href: "/admin",
    exact: true,
    badge: "Dashboard",
    allowedRoles: ALL_STAFF_ROLES,
  },
  {
    name: "User Management",
    href: "/admin/user_management",
    exact: false,
    badge: "/user",
    allowedRoles: ALL_STAFF_ROLES,
  },
  {
    name: "Title Management",
    href: "/admin/title_management",
    exact: false,
    badge: "/title",
    allowedRoles: ALL_STAFF_ROLES,
  },
  {
    name: "Achievements",
    href: "/admin/achievement_management",
    exact: false,
    badge: "/achievement",
    allowedRoles: ALL_STAFF_ROLES,
  },
  {
    name: "Game Statistics",
    href: "/admin/game_statistic_management",
    exact: false,
    badge: "/game-stats",
    allowedRoles: ALL_STAFF_ROLES,
  },
  {
    name: "Trophies",
    href: "/admin/trophy_management",
    exact: false,
    badge: "/trophy",
    allowedRoles: ALL_STAFF_ROLES,
  },
  {
    name: "API Management",
    href: "/admin/api_management",
    exact: false,
    badge: "/users-api",
    allowedRoles: ADMIN_ONLY_ROLE,
  },
];

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();

  const [adminStatus, setAdminStatus] = useState<
    "checking" | "verified" | "unauthorized"
  >("checking");
  const [userRole, setUserRole] = useState<UserRole | null>(null);

  // Verify staff access via GET /api/auth/admin/check and fetch exact role via GET /api/user/profile
  useEffect(() => {
    let isMounted = true;

    const checkAdminAndRole = async () => {
      try {
        const checkRes = await fetch("/api/auth/admin/check", {
          method: "GET",
          credentials: "include",
          cache: "no-store",
        });

        if (!checkRes.ok && checkRes.status !== 204) {
          if (isMounted) {
            setAdminStatus("unauthorized");
            setUserRole(null);
          }
          return;
        }

        const profileRes = await fetch("/api/user/profile", {
          method: "GET",
          credentials: "include",
          cache: "no-store",
        });

        if (profileRes.ok) {
          const profileData: UserProfileResponse = await profileRes.json();
          if (isMounted) {
            if (ALL_STAFF_ROLES.includes(profileData.role)) {
              setUserRole(profileData.role);
              setAdminStatus("verified");
            } else {
              setUserRole(profileData.role);
              setAdminStatus("unauthorized");
            }
          }
        } else {
          if (isMounted) {
            setAdminStatus("unauthorized");
            setUserRole(null);
          }
        }
      } catch {
        if (isMounted) {
          setAdminStatus("unauthorized");
          setUserRole(null);
        }
      }
    };

    checkAdminAndRole();

    return () => {
      isMounted = false;
    };
  }, [pathname]);

  // Sign out via POST /api/auth/signout
  const handleSignOut = async () => {
    try {
      await fetch("/api/auth/signout", {
        method: "POST",
        credentials: "include",
      });
    } catch {
      // Ignore signout errors to keep console clean
    } finally {
      router.push("/login");
    }
  };

  // Filter navigation items based on the user's role
  const visibleNavItems = NAV_ITEMS.filter((item) =>
    userRole ? item.allowedRoles.includes(userRole) : false
  );

  const isActive = (href: string, exact: boolean) => {
    if (exact) return pathname === href;
    return pathname?.startsWith(href);
  };

  // Check if current route requires ADMIN role (e.g., /admin/api_management)
  const isApiManagementRoute = pathname?.startsWith("/admin/api_management");
  const isRoleForbiddenForRoute =
    adminStatus === "verified" &&
    isApiManagementRoute &&
    userRole !== "ADMIN";

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans">
      {/* Top Admin Navigation Bar */}
      <nav className="border-b border-slate-800 bg-slate-950/90 backdrop-blur sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          {/* Brand & Links */}
          <div className="flex items-center gap-6 min-w-0">
            <Link
              href="/admin"
              className="flex items-center gap-2.5 group shrink-0"
            >
              <div className="w-8 h-8 rounded-xl bg-indigo-600 flex items-center justify-center text-white font-bold text-sm shadow-lg shadow-indigo-600/30 group-hover:bg-indigo-500 transition">
                ⚡
              </div>
              <div>
                <span className="font-bold text-white tracking-tight text-sm block leading-none">
                  SysAdmin Console
                </span>
                <span className="text-[10px] text-slate-400 font-mono">
                  NestJS Core v1.0
                </span>
              </div>
            </Link>

            <div className="hidden lg:flex items-center gap-1.5 bg-slate-900/90 p-1 rounded-xl border border-slate-800 overflow-x-auto">
              {visibleNavItems.map((item) => {
                const active = isActive(item.href, item.exact);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition flex items-center gap-2 ${
                      active
                        ? "bg-indigo-600 text-white shadow-sm"
                        : "text-slate-400 hover:text-slate-200 hover:bg-slate-800/60"
                    }`}
                  >
                    <span>{item.name}</span>
                    <span
                      className={`text-[10px] font-mono px-1.5 py-0.5 rounded ${
                        active
                          ? "bg-indigo-700/80 text-indigo-100"
                          : "bg-slate-800 text-slate-500"
                      }`}
                    >
                      {item.badge}
                    </span>
                  </Link>
                );
              })}
            </div>
          </div>

          {/* Right Status, Back to Profile & Sign Out */}
          <div className="flex items-center gap-3 shrink-0">
            <div className="hidden sm:flex items-center gap-2 px-3 py-1 rounded-full bg-slate-900 border border-slate-800 text-xs">
              <span
                className={`w-2 h-2 rounded-full ${
                  adminStatus === "verified"
                    ? "bg-emerald-400"
                    : adminStatus === "checking"
                    ? "bg-amber-400 animate-pulse"
                    : "bg-rose-500"
                }`}
              />
              <span className="text-slate-300 font-medium">
                {adminStatus === "verified"
                  ? `${userRole} Verified`
                  : adminStatus === "checking"
                  ? "Checking Auth..."
                  : "Unverified Session"}
              </span>
            </div>

            <Link
              href="/profile"
              className="px-3 py-1.5 rounded-xl text-xs font-medium bg-slate-900 hover:bg-indigo-500/10 text-slate-300 hover:text-indigo-400 border border-slate-800 hover:border-indigo-500/30 transition flex items-center gap-1.5"
            >
              <span>←</span>
              <span>Profile</span>
            </Link>

            <button
              onClick={handleSignOut}
              className="px-3 py-1.5 rounded-xl text-xs font-medium bg-slate-900 hover:bg-rose-500/10 text-slate-300 hover:text-rose-400 border border-slate-800 hover:border-rose-500/30 transition"
            >
              Sign Out
            </button>
          </div>
        </div>

        {/* Mobile & Tablet Navigation Bar */}
        <div className="lg:hidden border-t border-slate-800/80 px-4 py-2 flex items-center gap-2 overflow-x-auto bg-slate-900/40">
          {visibleNavItems.map((item) => {
            const active = isActive(item.href, item.exact);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition flex items-center gap-1.5 ${
                  active
                    ? "bg-indigo-600 text-white"
                    : "text-slate-400 hover:text-slate-200 bg-slate-900"
                }`}
              >
                <span>{item.name}</span>
                <span
                  className={`text-[10px] font-mono px-1 py-0.5 rounded ${
                    active
                      ? "bg-indigo-700/80 text-indigo-100"
                      : "bg-slate-800 text-slate-500"
                  }`}
                >
                  {item.badge}
                </span>
              </Link>
            );
          })}
        </div>
      </nav>

      {/* Page Content */}
      <div className="flex-1">
        {isRoleForbiddenForRoute ? (
          <div className="max-w-3xl mx-auto px-4 py-16 text-center">
            <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-8 shadow-xl">
              <div className="w-12 h-12 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-400 flex items-center justify-center mx-auto mb-4 text-xl font-bold">
                🔒
              </div>
              <h2 className="text-lg font-bold text-white mb-2">
                Admin Role Required
              </h2>
              <p className="text-sm text-slate-400 mb-6">
                The <span className="font-mono text-slate-300">/users-api/admin</span> endpoints are restricted to{" "}
                <span className="text-indigo-400 font-semibold">ADMIN</span> accounts. Your current role is{" "}
                <span className="text-amber-400 font-semibold">{userRole}</span>.
              </p>
              <Link
                href="/admin"
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold bg-indigo-600 hover:bg-indigo-500 text-white transition"
              >
                ← Back to Overview
              </Link>
            </div>
          </div>
        ) : (
          children
        )}
      </div>
    </div>
  );
}
