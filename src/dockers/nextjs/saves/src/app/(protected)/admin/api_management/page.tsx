"use client";

import React, { useState, useEffect, useCallback } from "react";

// ==========================================
// Types & DTOs (From OpenAPI Specification)
// ==========================================

export type Role = "ADMIN" | "DEVELOPER" | "EDITOR" | "USER";

export interface UserProfileBase {
  displayName: string | null;
  avatarUrl: string | null;
  pronoun: "he/him" | "she/her" | "they/them" | "prefer not to say" | null;
  signature: string | null;
  activeTitleId: string | null;
  cardTheme: "standard" | "Nasturzia";
}

export interface GetUserProfileDto {
  tagId: string;
  email: string;
  role: Role;
  createdAt: string;
  titleName: string | null;
  user_profile: UserProfileBase;
}

export interface UserDto {
  id: string;
  tagId: string;
  email: string;
  password?: string | null;
  role: Role;
  hashedRefreshToken?: string | null;
  createdAt: string;
}

export interface UsersApiKeyNoHashedDto {
  id: string;
  userId: string;
  keyName: string;
  keyPrefix: string;
  isRevoked: boolean;
  createdAt: string;
}

export interface UsersApiCreateDto {
  keyName: string;
}

export interface UsersApiCreateRawApiKeyDto extends UsersApiKeyNoHashedDto {
  rawApiKey: string; // DISPLAY ONE TIME ONLY!!
}

export interface UsersApiTotalUserApiCountDto {
  totalCount: number;
}

export interface UsersApiAllApiDto extends UsersApiKeyNoHashedDto {
  keyHashed: string;
  user: UserDto;
}

// ==========================================
// Role Permission Helpers
// ==========================================

const ALLOWED_SYSADMIN_ROLES: Role[] = ["ADMIN", "DEVELOPER", "EDITOR"];

const canViewSysAdmin = (role?: Role | null): boolean =>
  !!role && ALLOWED_SYSADMIN_ROLES.includes(role);

// OpenAPI Tag "Api Request Dev" (/users-api/admin/*) is strictly for ADMIN role only
const canManageAllSystemApis = (role?: Role | null): boolean =>
  role === "ADMIN";

// ==========================================
// Main Component
// ==========================================

export default function SysAdminApiManagementPage() {
  // Current Authenticated User & Role State
  const [currentUser, setCurrentUser] = useState<GetUserProfileDto | null>(null);
  const [authChecking, setAuthChecking] = useState<boolean>(true);
  const [accessDenied, setAccessDenied] = useState<boolean>(false);

  // Active View Tab ("admin" only available to ADMIN, "personal" available to ADMIN, DEVELOPER, EDITOR)
  const [activeTab, setActiveTab] = useState<"admin" | "personal">("personal");

  // System-Wide Admin Data & Pagination State (/users-api/admin/* - ADMIN only)
  const [allApis, setAllApis] = useState<UsersApiAllApiDto[]>([]);
  const [allApiTotalCount, setAllApiTotalCount] = useState<number>(0);
  const [adminLimit, setAdminLimit] = useState<number>(10);
  const [adminOffset, setAdminOffset] = useState<number>(0);
  const [adminLoading, setAdminLoading] = useState<boolean>(false);

  // Personal API Keys Data & Pagination State (/users-api/* - ADMIN, DEVELOPER, EDITOR)
  const [myApis, setMyApis] = useState<UsersApiKeyNoHashedDto[]>([]);
  const [myApiTotalCount, setMyApiTotalCount] = useState<number>(0);
  const [myLimit, setMyLimit] = useState<number>(10);
  const [myOffset, setMyOffset] = useState<number>(0);
  const [myLoading, setMyLoading] = useState<boolean>(false);

  // Lookup State (/users-api/admin/find for ADMIN, /users-api/find for personal)
  const [lookupScope, setLookupScope] = useState<"personal" | "admin">("personal");
  const [lookupMode, setLookupMode] = useState<"apiId" | "apiKey">("apiId");
  const [lookupQuery, setLookupQuery] = useState<string>("");
  const [lookupLoading, setLookupLoading] = useState<boolean>(false);

  // User API Count Lookup State (GET /users-api/totalUserApiCount?userId=...)
  const [countLookupUserId, setCountLookupUserId] = useState<string>("");
  const [queriedUserApiCount, setQueriedUserApiCount] = useState<number | null>(null);
  const [countLookupLoading, setCountLookupLoading] = useState<boolean>(false);

  // Modals & Drawers State
  const [isCreateModalOpen, setIsCreateModalOpen] = useState<boolean>(false);
  const [newlyCreatedKey, setNewlyCreatedKey] =
    useState<UsersApiCreateRawApiKeyDto | null>(null);
  const [copiedRawKey, setCopiedRawKey] = useState<boolean>(false);

  const [apiToDeleteAdmin, setApiToDeleteAdmin] =
    useState<UsersApiAllApiDto | null>(null);
  const [apiToRemovePersonal, setApiToRemovePersonal] =
    useState<UsersApiKeyNoHashedDto | null>(null);
  const [apiToRevokePersonal, setApiToRevokePersonal] =
    useState<UsersApiKeyNoHashedDto | null>(null);
  const [inspectedApi, setInspectedApi] = useState<{
    data: UsersApiKeyNoHashedDto | UsersApiAllApiDto;
    source: string;
  } | null>(null);

  // Create Form State (UsersApiCreateDto)
  const [createForm, setCreateForm] = useState<UsersApiCreateDto>({
    keyName: "",
  });
  const [submitting, setSubmitting] = useState<boolean>(false);

  // Notification Toast State
  const [toast, setToast] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  const showToast = useCallback((type: "success" | "error", message: string) => {
    setToast({ type, message });
    setTimeout(() => setToast(null), 4000);
  }, []);

  const getHeaders = useCallback(() => {
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
    };
    if (typeof window !== "undefined") {
      const token =
        localStorage.getItem("accessToken") || localStorage.getItem("token");
      if (token) {
        headers["Authorization"] = `Bearer ${token}`;
      }
    }
    return headers;
  }, []);

  const currentRole = currentUser?.role ?? null;
  const hasViewAccess = canViewSysAdmin(currentRole);
  const hasAdminApiAccess = canManageAllSystemApis(currentRole);

  // ==========================================
  // API Handlers
  // ==========================================

  // 0. Fetch Current User Profile First to Guard Role-Protected Endpoints
  useEffect(() => {
    let isMounted = true;

    const verifyCurrentUserRole = async () => {
      setAuthChecking(true);
      try {
        const res = await fetch("/api/user/profile", {
          method: "GET",
          headers: getHeaders(),
        });

        if (!res.ok) {
          if (isMounted) {
            setAccessDenied(true);
          }
          return;
        }

        const profile: GetUserProfileDto = await res.json();
        if (isMounted) {
          setCurrentUser(profile);
          if (!canViewSysAdmin(profile.role)) {
            setAccessDenied(true);
          } else if (canManageAllSystemApis(profile.role)) {
            // Default ADMIN to global view & admin lookup scope
            setActiveTab("admin");
            setLookupScope("admin");
          } else {
            // Default DEVELOPER and EDITOR to personal view & personal lookup scope
            setActiveTab("personal");
            setLookupScope("personal");
          }
        }
      } catch {
        if (isMounted) {
          setAccessDenied(true);
        }
      } finally {
        if (isMounted) {
          setAuthChecking(false);
        }
      }
    };

    verifyCurrentUserRole();
    return () => {
      isMounted = false;
    };
  }, [getHeaders]);

  // 1. Fetch System-Wide APIs (GET /users-api/admin/all) & Count (GET /users-api/admin/allApiCount)
  // Strictly guarded for: ADMIN only
  const fetchAdminApisAndCount = useCallback(async () => {
    if (!hasViewAccess || !hasAdminApiAccess) return;
    setAdminLoading(true);
    try {
      const [apisRes, countRes] = await Promise.all([
        fetch(`/api/users-api/admin/all?limit=${adminLimit}&offset=${adminOffset}`, {
          method: "GET",
          headers: getHeaders(),
        }),
        fetch(`/api/users-api/admin/allApiCount`, {
          method: "GET",
          headers: getHeaders(),
        }),
      ]);

      if (!apisRes.ok) {
        showToast("error", `Failed to fetch system APIs (HTTP ${apisRes.status})`);
        return;
      }

      const apisData: UsersApiAllApiDto[] = await apisRes.json();
      setAllApis(apisData);

      if (countRes.ok) {
        const countData: UsersApiTotalUserApiCountDto = await countRes.json();
        setAllApiTotalCount(countData.totalCount);
      }
    } catch {
      showToast("error", "Error connecting to admin API service.");
    } finally {
      setAdminLoading(false);
    }
  }, [hasViewAccess, hasAdminApiAccess, adminLimit, adminOffset, getHeaders, showToast]);

  // 2. Fetch Personal APIs (GET /users-api) & Count (GET /users-api/totalUserApiCount)
  // Allowed for: ADMIN, DEVELOPER, EDITOR
  const fetchMyApisAndCount = useCallback(async () => {
    if (!hasViewAccess) return;
    setMyLoading(true);
    try {
      const [apisRes, countRes] = await Promise.all([
        fetch(`/api/users-api?limit=${myLimit}&offset=${myOffset}`, {
          method: "GET",
          headers: getHeaders(),
        }),
        fetch(`/api/users-api/totalUserApiCount`, {
          method: "GET",
          headers: getHeaders(),
        }),
      ]);

      if (!apisRes.ok) {
        showToast("error", `Failed to fetch your API keys (HTTP ${apisRes.status})`);
        return;
      }

      const apisData: UsersApiKeyNoHashedDto[] = await apisRes.json();
      setMyApis(apisData);

      if (countRes.ok) {
        const countData: UsersApiTotalUserApiCountDto = await countRes.json();
        setMyApiTotalCount(countData.totalCount);
      }
    } catch {
      showToast("error", "Error connecting to API key service.");
    } finally {
      setMyLoading(false);
    }
  }, [hasViewAccess, myLimit, myOffset, getHeaders, showToast]);

  useEffect(() => {
    if (!authChecking && hasViewAccess) {
      fetchMyApisAndCount();
      if (hasAdminApiAccess) {
        fetchAdminApisAndCount();
      }
    }
  }, [
    authChecking,
    hasViewAccess,
    hasAdminApiAccess,
    fetchMyApisAndCount,
    fetchAdminApisAndCount,
  ]);

  // 3. Lookup Single API Key
  // - ADMIN Scope: GET /users-api/admin/find?apiId=... OR ?apiKey=... (ADMIN only)
  // - Personal Scope: GET /users-api/find?apiId=... OR ?apiKey=... (All SysAdmin roles)
  const handleApiLookup = async (
    e?: React.FormEvent,
    overrideScope?: "personal" | "admin",
    overrideMode?: "apiId" | "apiKey",
    overrideValue?: string
  ) => {
    if (e) e.preventDefault();
    if (!hasViewAccess) return;

    const scope = overrideScope || lookupScope;
    const mode = overrideMode || lookupMode;
    const query = (overrideValue ?? lookupQuery).trim();

    if (scope === "admin" && !hasAdminApiAccess) {
      showToast("error", "Only ADMIN can search system-wide API keys.");
      return;
    }

    if (!query) {
      showToast(
        "error",
        `Please enter an ${mode === "apiId" ? "API ID" : "API Key"}`
      );
      return;
    }

    setLookupLoading(true);
    try {
      const param = new URLSearchParams({ [mode]: query });
      const endpoint =
        scope === "admin" && hasAdminApiAccess
          ? `/api/users-api/admin/find?${param.toString()}`
          : `/api/users-api/find?${param.toString()}`;

      const res = await fetch(endpoint, {
        method: "GET",
        headers: getHeaders(),
      });

      if (!res.ok) {
        showToast("error", `API key lookup failed (HTTP ${res.status})`);
        return;
      }

      const apiData: UsersApiKeyNoHashedDto = await res.json();
      setInspectedApi({
        data: apiData,
        source:
          scope === "admin" && hasAdminApiAccess
            ? "GET /users-api/admin/find"
            : "GET /users-api/find",
      });
    } catch {
      showToast("error", "Failed to lookup API key.");
    } finally {
      setLookupLoading(false);
    }
  };

  // 4. Check Specific User's Total API Count (GET /users-api/totalUserApiCount?userId=...)
  const handleUserApiCountLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!hasViewAccess) return;

    const trimmedUserId = countLookupUserId.trim();
    if (!trimmedUserId) {
      showToast("error", "Please enter a target User ID.");
      return;
    }

    setCountLookupLoading(true);
    try {
      const params = new URLSearchParams({ userId: trimmedUserId });
      const res = await fetch(
        `/api/users-api/totalUserApiCount?${params.toString()}`,
        {
          method: "GET",
          headers: getHeaders(),
        }
      );

      if (!res.ok) {
        showToast("error", `Failed to get user API count (HTTP ${res.status})`);
        return;
      }

      const data: UsersApiTotalUserApiCountDto = await res.json();
      setQueriedUserApiCount(data.totalCount);
    } catch {
      showToast("error", "Error querying user API count.");
    } finally {
      setCountLookupLoading(false);
    }
  };

  // 5. Request New API Key (POST /users-api/request-new)
  const handleRequestNewApi = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!hasViewAccess) return;

    const trimmedName = createForm.keyName.trim();
    if (!trimmedName) {
      showToast("error", "Key Name is required.");
      return;
    }

    setSubmitting(true);
    const payload: UsersApiCreateDto = { keyName: trimmedName };

    try {
      const res = await fetch(`/api/users-api/request-new`, {
        method: "POST",
        headers: getHeaders(),
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        showToast("error", `Failed to generate API key (HTTP ${res.status})`);
        return;
      }

      const createdData: UsersApiCreateRawApiKeyDto = await res.json();
      showToast("success", "New API Key generated successfully.");
      setIsCreateModalOpen(false);
      setCreateForm({ keyName: "" });
      setCopiedRawKey(false);
      setNewlyCreatedKey(createdData);

      fetchMyApisAndCount();
      if (hasAdminApiAccess) {
        fetchAdminApisAndCount();
      }
    } catch {
      showToast("error", "Error generating new API key.");
    } finally {
      setSubmitting(false);
    }
  };

  // 6. Revoke Personal API Key (PATCH /users-api/revoke?apiId=...)
  const handleRevokePersonalApi = async () => {
    if (!apiToRevokePersonal || !hasViewAccess) return;

    setSubmitting(true);
    try {
      const params = new URLSearchParams({ apiId: apiToRevokePersonal.id });
      const res = await fetch(`/api/users-api/revoke?${params.toString()}`, {
        method: "PATCH",
        headers: getHeaders(),
      });

      if (!res.ok) {
        showToast("error", `Failed to revoke API key (HTTP ${res.status})`);
        return;
      }

      const updatedKey: UsersApiKeyNoHashedDto = await res.json();
      setMyApis((prev) =>
        prev.map((item) => (item.id === updatedKey.id ? updatedKey : item))
      );
      showToast("success", `API Key "${updatedKey.keyName}" revoked.`);
      setApiToRevokePersonal(null);

      if (hasAdminApiAccess) {
        fetchAdminApisAndCount();
      }
    } catch {
      showToast("error", "Error revoking API key.");
    } finally {
      setSubmitting(false);
    }
  };

  // 7. Remove Personal API Key (DELETE /users-api/remove?apiId=...)
  const handleRemovePersonalApi = async () => {
    if (!apiToRemovePersonal || !hasViewAccess) return;

    setSubmitting(true);
    try {
      const params = new URLSearchParams({ apiId: apiToRemovePersonal.id });
      const res = await fetch(`/api/users-api/remove?${params.toString()}`, {
        method: "DELETE",
        headers: getHeaders(),
      });

      if (!res.ok) {
        showToast("error", `Failed to remove API key (HTTP ${res.status})`);
        return;
      }

      showToast("success", "Personal API key permanently removed.");
      setApiToRemovePersonal(null);
      fetchMyApisAndCount();
      if (hasAdminApiAccess) {
        fetchAdminApisAndCount();
      }
    } catch {
      showToast("error", "Failed to remove personal API key.");
    } finally {
      setSubmitting(false);
    }
  };

  // 8. Admin Delete Any API Key (DELETE /users-api/admin/delete?apiId=...) — Strictly ADMIN only
  const handleAdminDeleteApi = async () => {
    if (!apiToDeleteAdmin) return;
    if (!hasAdminApiAccess) {
      showToast("error", "Only ADMIN can delete system-wide API keys.");
      setApiToDeleteAdmin(null);
      return;
    }

    setSubmitting(true);
    try {
      const params = new URLSearchParams({ apiId: apiToDeleteAdmin.id });
      const res = await fetch(
        `/api/users-api/admin/delete?${params.toString()}`,
        {
          method: "DELETE",
          headers: getHeaders(),
        }
      );

      if (res.status === 401 || res.status === 403) {
        showToast(
          "error",
          `Access Denied (${res.status}): Only ADMIN role is permitted.`
        );
        return;
      }

      if (!res.ok) {
        showToast("error", `Admin delete failed (HTTP ${res.status})`);
        return;
      }

      showToast("success", "System API key permanently deleted by Admin.");
      setApiToDeleteAdmin(null);
      fetchAdminApisAndCount();
      fetchMyApisAndCount();
    } catch {
      showToast("error", "Failed to delete API key.");
    } finally {
      setSubmitting(false);
    }
  };

  // ==========================================
  // UI Helpers
  // ==========================================

  const getRoleBadgeStyle = (role: Role) => {
    switch (role) {
      case "ADMIN":
        return "bg-rose-500/10 text-rose-400 border-rose-500/30";
      case "DEVELOPER":
        return "bg-sky-500/10 text-sky-400 border-sky-500/30";
      case "EDITOR":
        return "bg-amber-500/10 text-amber-400 border-amber-500/30";
      case "USER":
      default:
        return "bg-emerald-500/10 text-emerald-400 border-emerald-500/30";
    }
  };

  const getStatusBadgeStyle = (isRevoked: boolean) =>
    isRevoked
      ? "bg-rose-500/10 text-rose-400 border-rose-500/30"
      : "bg-emerald-500/10 text-emerald-400 border-emerald-500/30";

  const adminCurrentPage = Math.floor(adminOffset / adminLimit) + 1;
  const adminTotalPages = Math.max(1, Math.ceil(allApiTotalCount / adminLimit));

  const myCurrentPage = Math.floor(myOffset / myLimit) + 1;
  const myTotalPages = Math.max(1, Math.ceil(myApiTotalCount / myLimit));

  const copyToClipboard = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedRawKey(true);
      showToast("success", "Raw API key copied to clipboard.");
    } catch {
      showToast("error", "Could not copy to clipboard.");
    }
  };

  // ==========================================
  // Auth / Role Guard Views
  // ==========================================

  if (authChecking) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center font-sans">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 rounded-full border-2 border-indigo-500 border-t-transparent animate-spin" />
          <p className="text-sm text-slate-400">
            Verifying SysAdmin permissions...
          </p>
        </div>
      </div>
    );
  }

  if (accessDenied || !hasViewAccess) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-4 font-sans">
        <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-md w-full p-6 text-center space-y-4 shadow-2xl">
          <div className="w-12 h-12 rounded-full bg-rose-500/10 border border-rose-500/30 text-rose-400 flex items-center justify-center mx-auto text-lg font-bold">
            !
          </div>
          <h1 className="text-lg font-bold text-white">Access Restricted</h1>
          <p className="text-xs text-slate-400 leading-relaxed">
            You must be signed in with an{" "}
            <span className="text-rose-400 font-semibold">ADMIN</span>,{" "}
            <span className="text-sky-400 font-semibold">DEVELOPER</span>, or{" "}
            <span className="text-amber-400 font-semibold">EDITOR</span> role to
            view this page.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 font-sans">
      {/* Toast Notification */}
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 flex items-center gap-3 px-4 py-3 rounded-xl border shadow-2xl bg-slate-900 border-slate-700">
          <span
            className={`w-2.5 h-2.5 rounded-full ${
              toast.type === "success" ? "bg-emerald-400" : "bg-rose-500"
            }`}
          />
          <p className="text-sm font-medium text-slate-200">{toast.message}</p>
          <button
            onClick={() => setToast(null)}
            className="text-slate-400 hover:text-slate-200 text-xs ml-2"
          >
            ✕
          </button>
        </div>
      )}

      {/* Top Header */}
      <header className="border-b border-slate-800 bg-slate-900/60 backdrop-blur sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <h1 className="text-xl font-bold tracking-tight text-white">
              SysAdmin API Management
            </h1>
            {currentRole && (
              <span
                className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full border ${getRoleBadgeStyle(
                  currentRole
                )}`}
              >
                {currentRole}
              </span>
            )}
          </div>

          <div className="flex items-center gap-3">
            {hasAdminApiAccess && (
              <div className="flex items-center bg-slate-950 p-1 rounded-xl border border-slate-800 text-xs">
                <button
                  onClick={() => setActiveTab("admin")}
                  className={`px-3 py-1.5 rounded-lg font-medium transition ${
                    activeTab === "admin"
                      ? "bg-indigo-600 text-white"
                      : "text-slate-400 hover:text-slate-200"
                  }`}
                >
                  All System APIs (Admin)
                </button>
                <button
                  onClick={() => setActiveTab("personal")}
                  className={`px-3 py-1.5 rounded-lg font-medium transition ${
                    activeTab === "personal"
                      ? "bg-indigo-600 text-white"
                      : "text-slate-400 hover:text-slate-200"
                  }`}
                >
                  My API Keys
                </button>
              </div>
            )}

            <button
              onClick={() => setIsCreateModalOpen(true)}
              className="px-4 py-2 rounded-lg text-sm font-semibold bg-indigo-600 hover:bg-indigo-500 text-white shadow-lg shadow-indigo-600/20 transition flex items-center gap-2"
            >
              <span>+</span> Request New API Key
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        {/* Metrics & Lookup Row */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Metric Cards */}
          <div className="lg:col-span-5 grid grid-cols-2 gap-4">
            <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-5 flex flex-col justify-between">
              <span className="text-xs font-medium text-slate-400 uppercase tracking-wider">
                My API Keys
              </span>
              <div className="mt-2 flex items-baseline justify-between">
                <span className="text-3xl font-extrabold text-white">
                  {myApiTotalCount}
                </span>
                <span className="text-[11px] text-slate-500 font-mono">
                  /users-api/totalUserApiCount
                </span>
              </div>
            </div>

            {hasAdminApiAccess ? (
              <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-5 flex flex-col justify-between">
                <span className="text-xs font-medium text-rose-400 uppercase tracking-wider">
                  Total System APIs
                </span>
                <div className="mt-2 flex items-baseline justify-between">
                  <span className="text-3xl font-extrabold text-white">
                    {allApiTotalCount}
                  </span>
                  <span className="text-[11px] text-slate-500 font-mono">
                    /users-api/admin/allApiCount
                  </span>
                </div>
              </div>
            ) : (
              <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-5 flex flex-col justify-between">
                <span className="text-xs font-medium text-slate-400 uppercase tracking-wider">
                  My Active / Revoked
                </span>
                <div className="mt-2 flex flex-wrap items-center gap-3 text-xs">
                  <span className="text-emerald-400 font-semibold">
                    {myApis.filter((k) => !k.isRevoked).length} Active
                  </span>
                  <span className="text-rose-400 font-semibold">
                    {myApis.filter((k) => k.isRevoked).length} Revoked
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* API Key Lookup & User API Count Check */}
          <div className="lg:col-span-7 bg-slate-900/70 border border-slate-800 rounded-2xl p-5 space-y-4">
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-medium text-slate-400 uppercase tracking-wider">
                  API Key Lookup (
                  {lookupScope === "admin" && hasAdminApiAccess
                    ? "GET /users-api/admin/find"
                    : "GET /users-api/find"}
                  )
                </span>
                <span className="text-[11px] text-slate-500">
                  Query by apiId or apiKey
                </span>
              </div>
              <form
                onSubmit={handleApiLookup}
                className="flex flex-col sm:flex-row gap-2"
              >
                {hasAdminApiAccess && (
                  <select
                    value={lookupScope}
                    onChange={(e) =>
                      setLookupScope(e.target.value as "personal" | "admin")
                    }
                    className="px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
                  >
                    <option value="admin">Admin Scope (/admin/find)</option>
                    <option value="personal">Personal Scope (/find)</option>
                  </select>
                )}
                <select
                  value={lookupMode}
                  onChange={(e) =>
                    setLookupMode(e.target.value as "apiId" | "apiKey")
                  }
                  className="px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-sm text-slate-200 focus:outline-none focus:border-indigo-500"
                >
                  <option value="apiId">By API ID (?apiId=)</option>
                  <option value="apiKey">By API Key (?apiKey=)</option>
                </select>
                <input
                  type="text"
                  value={lookupQuery}
                  onChange={(e) => setLookupQuery(e.target.value)}
                  placeholder={
                    lookupMode === "apiId"
                      ? "Enter API Key UUID"
                      : "Enter raw or prefix API key"
                  }
                  className="flex-1 px-3.5 py-2 bg-slate-950 border border-slate-800 rounded-xl text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-indigo-500"
                />
                <button
                  type="submit"
                  disabled={lookupLoading}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-100 text-sm font-medium rounded-xl border border-slate-700 transition disabled:opacity-50"
                >
                  {lookupLoading ? "Searching..." : "Lookup"}
                </button>
              </form>
            </div>

            {/* Check Total API Count by User ID */}
            <div className="pt-3 border-t border-slate-800/80">
              <form
                onSubmit={handleUserApiCountLookup}
                className="flex flex-col sm:flex-row items-center gap-2"
              >
                <span className="text-xs text-slate-400 whitespace-nowrap">
                  User API Count (<code className="text-indigo-400">?userId=</code>):
                </span>
                <input
                  type="text"
                  value={countLookupUserId}
                  onChange={(e) => setCountLookupUserId(e.target.value)}
                  placeholder="Enter target User UUID"
                  className="flex-1 w-full px-3 py-1.5 bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-indigo-500"
                />
                <button
                  type="submit"
                  disabled={countLookupLoading}
                  className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium rounded-xl border border-slate-700 transition disabled:opacity-50"
                >
                  {countLookupLoading ? "Checking..." : "Check Count"}
                </button>
                {queriedUserApiCount !== null && (
                  <span className="px-2.5 py-1 rounded-lg bg-indigo-500/10 border border-indigo-500/30 text-indigo-300 text-xs font-semibold">
                    Total: {queriedUserApiCount}
                  </span>
                )}
              </form>
            </div>
          </div>
        </div>

        {/* ==========================================
            TABLE 1: System-Wide API Keys (ADMIN ONLY)
            GET /users-api/admin/all
            ========================================== */}
        {hasAdminApiAccess && activeTab === "admin" && (
          <div className="bg-slate-900/70 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
            <div className="px-6 py-4 border-b border-slate-800 flex flex-wrap items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-base font-semibold text-white">
                    All System API Keys
                  </h2>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-rose-500/10 text-rose-400 border border-rose-500/30">
                    ADMIN ONLY
                  </span>
                </div>
                <p className="text-xs text-slate-400">
                  <code className="text-indigo-400">
                    GET /users-api/admin/all?limit={adminLimit}&offset={adminOffset}
                  </code>
                </p>
              </div>
              <div className="flex items-center gap-3">
                <label className="text-xs text-slate-400">Limit:</label>
                <select
                  value={adminLimit}
                  onChange={(e) => {
                    setAdminLimit(Number(e.target.value));
                    setAdminOffset(0);
                  }}
                  className="bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1 text-xs text-slate-200"
                >
                  <option value={5}>5</option>
                  <option value={10}>10</option>
                  <option value={25}>25</option>
                  <option value={50}>50</option>
                </select>
                <button
                  onClick={fetchAdminApisAndCount}
                  className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs border border-slate-700"
                >
                  ↻ Refresh
                </button>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-800/80 text-[11px] font-semibold uppercase tracking-wider text-slate-400 bg-slate-950/40">
                    <th className="py-3.5 px-6">Key Name & ID</th>
                    <th className="py-3.5 px-4">Key Prefix & Hash</th>
                    <th className="py-3.5 px-4">Owner (User)</th>
                    <th className="py-3.5 px-4">Status</th>
                    <th className="py-3.5 px-4">Created At</th>
                    <th className="py-3.5 px-6 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60 text-sm">
                  {adminLoading ? (
                    <tr>
                      <td colSpan={6} className="py-12 text-center text-slate-400">
                        Fetching all system API keys...
                      </td>
                    </tr>
                  ) : allApis.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-12 text-center text-slate-400">
                        No system API keys found.
                      </td>
                    </tr>
                  ) : (
                    allApis.map((apiItem) => (
                      <tr
                        key={apiItem.id}
                        className="hover:bg-slate-800/30 transition"
                      >
                        <td className="py-4 px-6">
                          <div className="font-medium text-white">
                            {apiItem.keyName}
                          </div>
                          <div
                            className="font-mono text-[11px] text-slate-500 truncate max-w-[180px]"
                            title={apiItem.id}
                          >
                            {apiItem.id}
                          </div>
                        </td>

                        <td className="py-4 px-4">
                          <span className="font-mono text-xs px-2 py-0.5 rounded bg-slate-800 text-indigo-300 border border-slate-700">
                            {apiItem.keyPrefix}...
                          </span>
                          <div
                            className="font-mono text-[10px] text-slate-500 truncate max-w-[160px] mt-1"
                            title={apiItem.keyHashed}
                          >
                            Hash: {apiItem.keyHashed}
                          </div>
                        </td>

                        <td className="py-4 px-4">
                          <div className="flex items-center gap-2">
                            <span className="text-xs text-slate-200 font-medium">
                              {apiItem.user?.email || "Unknown"}
                            </span>
                            {apiItem.user?.role && (
                              <span
                                className={`text-[10px] font-bold px-2 py-0.5 rounded border ${getRoleBadgeStyle(
                                  apiItem.user.role
                                )}`}
                              >
                                {apiItem.user.role}
                              </span>
                            )}
                          </div>
                          <div className="font-mono text-[11px] text-indigo-400">
                            #{apiItem.user?.tagId} •{" "}
                            <span className="text-slate-500">
                              {apiItem.userId.slice(0, 8)}...
                            </span>
                          </div>
                        </td>

                        <td className="py-4 px-4">
                          <span
                            className={`inline-block text-xs font-semibold px-2.5 py-0.5 rounded-full border ${getStatusBadgeStyle(
                              apiItem.isRevoked
                            )}`}
                          >
                            {apiItem.isRevoked ? "REVOKED" : "ACTIVE"}
                          </span>
                        </td>

                        <td className="py-4 px-4 text-xs text-slate-400 whitespace-nowrap">
                          {new Date(apiItem.createdAt).toLocaleDateString(
                            undefined,
                            {
                              year: "numeric",
                              month: "short",
                              day: "2-digit",
                            }
                          )}
                        </td>

                        <td className="py-4 px-6 text-right whitespace-nowrap">
                          <div className="flex items-center justify-end gap-2">
                            <button
                              onClick={() =>
                                setInspectedApi({
                                  data: apiItem,
                                  source: "GET /users-api/admin/all",
                                })
                              }
                              className="px-2.5 py-1 rounded-lg text-xs font-medium bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition"
                            >
                              Inspect
                            </button>
                            <button
                              onClick={() => setApiToDeleteAdmin(apiItem)}
                              className="px-2.5 py-1 rounded-lg text-xs font-medium bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/20 transition"
                            >
                              Admin Delete
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination Footer */}
            <div className="px-6 py-4 border-t border-slate-800 flex items-center justify-between text-xs text-slate-400">
              <div>
                Offset <span className="text-white font-medium">{adminOffset}</span>{" "}
                • Showing{" "}
                <span className="text-white font-medium">{allApis.length}</span> of{" "}
                <span className="text-white font-medium">{allApiTotalCount}</span>{" "}
                system API keys
              </div>
              <div className="flex items-center gap-2">
                <button
                  disabled={adminOffset === 0}
                  onClick={() =>
                    setAdminOffset(Math.max(0, adminOffset - adminLimit))
                  }
                  className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 disabled:opacity-40 disabled:pointer-events-none"
                >
                  Previous
                </button>
                <span className="px-2">
                  Page {adminCurrentPage} of {adminTotalPages}
                </span>
                <button
                  disabled={adminOffset + adminLimit >= allApiTotalCount}
                  onClick={() => setAdminOffset(adminOffset + adminLimit)}
                  className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 disabled:opacity-40 disabled:pointer-events-none"
                >
                  Next
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ==========================================
            TABLE 2: Personal API Keys (ADMIN, DEVELOPER, EDITOR)
            GET /users-api
            ========================================== */}
        {(!hasAdminApiAccess || activeTab === "personal") && (
          <div className="bg-slate-900/70 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
            <div className="px-6 py-4 border-b border-slate-800 flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="text-base font-semibold text-white">
                  My Personal API Keys
                </h2>
                <p className="text-xs text-slate-400">
                  <code className="text-indigo-400">
                    GET /users-api?limit={myLimit}&offset={myOffset}
                  </code>
                </p>
              </div>
              <div className="flex items-center gap-3">
                <label className="text-xs text-slate-400">Limit:</label>
                <select
                  value={myLimit}
                  onChange={(e) => {
                    setMyLimit(Number(e.target.value));
                    setMyOffset(0);
                  }}
                  className="bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1 text-xs text-slate-200"
                >
                  <option value={5}>5</option>
                  <option value={10}>10</option>
                  <option value={25}>25</option>
                  <option value={50}>50</option>
                </select>
                <button
                  onClick={fetchMyApisAndCount}
                  className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs border border-slate-700"
                >
                  ↻ Refresh
                </button>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-800/80 text-[11px] font-semibold uppercase tracking-wider text-slate-400 bg-slate-950/40">
                    <th className="py-3.5 px-6">Key Name</th>
                    <th className="py-3.5 px-4">Key Prefix</th>
                    <th className="py-3.5 px-4">API Key UUID</th>
                    <th className="py-3.5 px-4">Status</th>
                    <th className="py-3.5 px-4">Created At</th>
                    <th className="py-3.5 px-6 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60 text-sm">
                  {myLoading ? (
                    <tr>
                      <td colSpan={6} className="py-12 text-center text-slate-400">
                        Fetching your API keys...
                      </td>
                    </tr>
                  ) : myApis.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-12 text-center text-slate-400">
                        You have not generated any API keys yet.
                      </td>
                    </tr>
                  ) : (
                    myApis.map((apiItem) => (
                      <tr
                        key={apiItem.id}
                        className="hover:bg-slate-800/30 transition"
                      >
                        <td className="py-4 px-6 font-medium text-white">
                          {apiItem.keyName}
                        </td>

                        <td className="py-4 px-4">
                          <span className="font-mono text-xs px-2 py-0.5 rounded bg-slate-800 text-indigo-300 border border-slate-700">
                            {apiItem.keyPrefix}...
                          </span>
                        </td>

                        <td className="py-4 px-4">
                          <div
                            className="font-mono text-xs text-slate-400 truncate max-w-[200px]"
                            title={apiItem.id}
                          >
                            {apiItem.id}
                          </div>
                        </td>

                        <td className="py-4 px-4">
                          <span
                            className={`inline-block text-xs font-semibold px-2.5 py-0.5 rounded-full border ${getStatusBadgeStyle(
                              apiItem.isRevoked
                            )}`}
                          >
                            {apiItem.isRevoked ? "REVOKED" : "ACTIVE"}
                          </span>
                        </td>

                        <td className="py-4 px-4 text-xs text-slate-400 whitespace-nowrap">
                          {new Date(apiItem.createdAt).toLocaleDateString(
                            undefined,
                            {
                              year: "numeric",
                              month: "short",
                              day: "2-digit",
                            }
                          )}
                        </td>

                        <td className="py-4 px-6 text-right whitespace-nowrap">
                          <div className="flex items-center justify-end gap-2">
                            <button
                              onClick={() =>
                                handleApiLookup(
                                  undefined,
                                  "personal",
                                  "apiId",
                                  apiItem.id
                                )
                              }
                              className="px-2.5 py-1 rounded-lg text-xs font-medium bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition"
                            >
                              Inspect
                            </button>
                            {!apiItem.isRevoked && (
                              <button
                                onClick={() => setApiToRevokePersonal(apiItem)}
                                className="px-2.5 py-1 rounded-lg text-xs font-medium bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 border border-amber-500/20 transition"
                              >
                                Revoke
                              </button>
                            )}
                            <button
                              onClick={() => setApiToRemovePersonal(apiItem)}
                              className="px-2.5 py-1 rounded-lg text-xs font-medium bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/20 transition"
                            >
                              Remove
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination Footer */}
            <div className="px-6 py-4 border-t border-slate-800 flex items-center justify-between text-xs text-slate-400">
              <div>
                Offset <span className="text-white font-medium">{myOffset}</span> •{" "}
                Showing{" "}
                <span className="text-white font-medium">{myApis.length}</span> of{" "}
                <span className="text-white font-medium">{myApiTotalCount}</span>{" "}
                personal API keys
              </div>
              <div className="flex items-center gap-2">
                <button
                  disabled={myOffset === 0}
                  onClick={() => setMyOffset(Math.max(0, myOffset - myLimit))}
                  className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 disabled:opacity-40 disabled:pointer-events-none"
                >
                  Previous
                </button>
                <span className="px-2">
                  Page {myCurrentPage} of {myTotalPages}
                </span>
                <button
                  disabled={myOffset + myLimit >= myApiTotalCount}
                  onClick={() => setMyOffset(myOffset + myLimit)}
                  className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 disabled:opacity-40 disabled:pointer-events-none"
                >
                  Next
                </button>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* ==========================================
          MODAL 1: Request New API Key (POST /users-api/request-new)
          ========================================== */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-md w-full p-6 shadow-2xl">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-lg font-bold text-white">
                  Request New API Key
                </h3>
                <p className="text-xs text-slate-400">
                  POST /users-api/request-new
                </p>
              </div>
              <button
                onClick={() => setIsCreateModalOpen(false)}
                className="text-slate-400 hover:text-white"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleRequestNewApi} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  Key Name <span className="text-rose-400">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={createForm.keyName}
                  onChange={(e) =>
                    setCreateForm({ ...createForm, keyName: e.target.value })
                  }
                  placeholder="e.g. Production Analytics Key"
                  className="w-full px-3.5 py-2 bg-slate-950 border border-slate-800 rounded-xl text-sm text-white focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsCreateModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-sm text-slate-300 hover:bg-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 rounded-xl text-sm font-semibold bg-indigo-600 hover:bg-indigo-500 text-white disabled:opacity-50"
                >
                  {submitting ? "Generating..." : "Generate Key"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ==========================================
          MODAL 2: One-Time Raw API Key Display (UsersApiCreateRawApiKeyDto)
          ========================================== */}
      {newlyCreatedKey && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="bg-slate-900 border border-amber-500/40 rounded-2xl max-w-lg w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-amber-500/10 text-amber-300 border border-amber-500/30">
                Display One Time Only
              </span>
              <span className="text-xs font-mono text-slate-400">
                Prefix: {newlyCreatedKey.keyPrefix}
              </span>
            </div>

            <div>
              <h3 className="text-lg font-bold text-white">
                Save Your Raw API Key
              </h3>
              <p className="text-xs text-slate-300 mt-1">
                Please copy and store this raw API key now. For security reasons,
                it will never be shown again after you close this dialog.
              </p>
            </div>

            <div className="p-3.5 bg-slate-950 border border-slate-800 rounded-xl flex items-center justify-between gap-3">
              <code className="text-xs text-emerald-400 font-mono break-all">
                {newlyCreatedKey.rawApiKey}
              </code>
              <button
                type="button"
                onClick={() => copyToClipboard(newlyCreatedKey.rawApiKey)}
                className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-indigo-600 hover:bg-indigo-500 text-white flex-shrink-0"
              >
                {copiedRawKey ? "Copied ✓" : "Copy"}
              </button>
            </div>

            <div className="pt-2 flex justify-end">
              <button
                type="button"
                onClick={() => setNewlyCreatedKey(null)}
                className="px-4 py-2 rounded-xl text-sm font-semibold bg-slate-800 hover:bg-slate-700 text-white"
              >
                I Have Saved This Key
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ==========================================
          MODAL 3: Revoke Personal API Confirmation (PATCH /users-api/revoke)
          ========================================== */}
      {apiToRevokePersonal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-md w-full p-6 shadow-2xl">
            <h3 className="text-lg font-bold text-white">Revoke API Key</h3>
            <p className="text-xs text-slate-400 mt-1">
              PATCH /users-api/revoke?apiId={apiToRevokePersonal.id}
            </p>
            <p className="text-sm text-slate-300 mt-4">
              Are you sure you want to revoke{" "}
              <span className="font-semibold text-white">
                {apiToRevokePersonal.keyName}
              </span>{" "}
              (<code className="text-indigo-300">{apiToRevokePersonal.keyPrefix}...</code>
              )? Requests using this key will immediately be rejected.
            </p>
            <div className="mt-6 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setApiToRevokePersonal(null)}
                className="px-4 py-2 rounded-xl text-sm text-slate-300 hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={handleRevokePersonalApi}
                className="px-4 py-2 rounded-xl text-sm font-semibold bg-amber-600 hover:bg-amber-500 text-white disabled:opacity-50"
              >
                {submitting ? "Revoking..." : "Confirm Revoke"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ==========================================
          MODAL 4: Remove Personal API Confirmation (DELETE /users-api/remove)
          ========================================== */}
      {apiToRemovePersonal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-md w-full p-6 shadow-2xl">
            <h3 className="text-lg font-bold text-white">Remove Personal API Key</h3>
            <p className="text-xs text-slate-400 mt-1">
              DELETE /users-api/remove?apiId={apiToRemovePersonal.id}
            </p>
            <p className="text-sm text-slate-300 mt-4">
              Permanently remove{" "}
              <span className="font-semibold text-white">
                {apiToRemovePersonal.keyName}
              </span>{" "}
              from your account?
            </p>
            <div className="mt-6 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setApiToRemovePersonal(null)}
                className="px-4 py-2 rounded-xl text-sm text-slate-300 hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={handleRemovePersonalApi}
                className="px-4 py-2 rounded-xl text-sm font-semibold bg-rose-600 hover:bg-rose-500 text-white disabled:opacity-50"
              >
                {submitting ? "Removing..." : "Confirm Remove"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ==========================================
          MODAL 5: Admin Delete System API Confirmation (DELETE /users-api/admin/delete)
          Allowed for: ADMIN only
          ========================================== */}
      {hasAdminApiAccess && apiToDeleteAdmin && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-md w-full p-6 shadow-2xl">
            <h3 className="text-lg font-bold text-white">
              Admin Delete System API Key
            </h3>
            <p className="text-xs text-slate-400 mt-1">
              DELETE /users-api/admin/delete?apiId={apiToDeleteAdmin.id}
            </p>
            <p className="text-sm text-slate-300 mt-4">
              Are you sure you want to permanently delete{" "}
              <span className="font-semibold text-white">
                {apiToDeleteAdmin.keyName}
              </span>{" "}
              owned by{" "}
              <span className="text-indigo-300 font-mono">
                {apiToDeleteAdmin.user?.email || apiToDeleteAdmin.userId}
              </span>
              ?
            </p>
            <div className="mt-6 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setApiToDeleteAdmin(null)}
                className="px-4 py-2 rounded-xl text-sm text-slate-300 hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={handleAdminDeleteApi}
                className="px-4 py-2 rounded-xl text-sm font-semibold bg-rose-600 hover:bg-rose-500 text-white disabled:opacity-50"
              >
                {submitting ? "Deleting..." : "Confirm Admin Delete"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ==========================================
          MODAL 6: Inspected API Key Drawer
          ========================================== */}
      {inspectedApi && (
        <div className="fixed inset-0 z-50 flex items-center justify-end bg-black/60 backdrop-blur-sm">
          <div className="bg-slate-900 border-l border-slate-800 h-full max-w-md w-full p-6 overflow-y-auto flex flex-col justify-between">
            <div className="space-y-6">
              <div className="flex items-center justify-between border-b border-slate-800 pb-4">
                <div>
                  <h3 className="text-lg font-bold text-white">
                    API Key Details
                  </h3>
                  <p className="text-xs text-indigo-400 font-mono">
                    {inspectedApi.source}
                  </p>
                </div>
                <button
                  onClick={() => setInspectedApi(null)}
                  className="text-slate-400 hover:text-white text-sm"
                >
                  ✕
                </button>
              </div>

              <div className="rounded-2xl p-5 bg-slate-950 border border-slate-800 space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-base font-bold text-white">
                    {inspectedApi.data.keyName}
                  </h4>
                  <span
                    className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full border ${getStatusBadgeStyle(
                      inspectedApi.data.isRevoked
                    )}`}
                  >
                    {inspectedApi.data.isRevoked ? "REVOKED" : "ACTIVE"}
                  </span>
                </div>
                <p className="text-xs font-mono text-indigo-400">
                  Prefix: {inspectedApi.data.keyPrefix}...
                </p>
              </div>

              <div className="space-y-3 text-xs">
                <div className="flex justify-between py-2 border-b border-slate-800/80">
                  <span className="text-slate-400">API ID</span>
                  <span className="text-slate-200 font-mono">
                    {inspectedApi.data.id}
                  </span>
                </div>
                <div className="flex justify-between py-2 border-b border-slate-800/80">
                  <span className="text-slate-400">Owner User ID</span>
                  <span className="text-slate-200 font-mono">
                    {inspectedApi.data.userId}
                  </span>
                </div>
                {"keyHashed" in inspectedApi.data && (
                  <div className="py-2 border-b border-slate-800/80 space-y-1">
                    <span className="text-slate-400 block">Key Hashed</span>
                    <span className="text-slate-300 font-mono text-[11px] break-all block">
                      {inspectedApi.data.keyHashed}
                    </span>
                  </div>
                )}
                {"user" in inspectedApi.data && inspectedApi.data.user && (
                  <>
                    <div className="flex justify-between py-2 border-b border-slate-800/80">
                      <span className="text-slate-400">Owner Email</span>
                      <span className="text-slate-200">
                        {inspectedApi.data.user.email}
                      </span>
                    </div>
                    <div className="flex justify-between py-2 border-b border-slate-800/80">
                      <span className="text-slate-400">Owner Tag ID</span>
                      <span className="text-indigo-300 font-mono">
                        #{inspectedApi.data.user.tagId}
                      </span>
                    </div>
                    <div className="flex justify-between py-2 border-b border-slate-800/80">
                      <span className="text-slate-400">Owner Role</span>
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded border ${getRoleBadgeStyle(
                          inspectedApi.data.user.role
                        )}`}
                      >
                        {inspectedApi.data.user.role}
                      </span>
                    </div>
                  </>
                )}
                <div className="flex justify-between py-2 border-b border-slate-800/80">
                  <span className="text-slate-400">Created At</span>
                  <span className="text-slate-200">
                    {new Date(inspectedApi.data.createdAt).toLocaleString()}
                  </span>
                </div>
              </div>
            </div>

            <button
              onClick={() => setInspectedApi(null)}
              className="w-full py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-sm font-medium text-slate-200 transition"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
