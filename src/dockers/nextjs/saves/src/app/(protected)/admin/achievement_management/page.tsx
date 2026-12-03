"use client";

import React, { useState, useEffect, useCallback } from "react";

// ==========================================
// OpenAPI TypeScript Definitions
// ==========================================

export type UserRole = "ADMIN" | "DEVELOPER" | "EDITOR" | "USER";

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
  role: UserRole;
  createdAt: string;
  titleName: string | null;
  user_profile: UserProfileBase;
}

export interface TitleNoIdDto {
  name: string;
  description: string | null;
  createdAt: string;
}

export interface TitleDto extends TitleNoIdDto {
  id: string;
}

export interface TrophyNoIdDto {
  name: string;
  description: string | null;
  imageUrl: string | null;
  createdAt: string;
}

export interface TrophyDto extends TrophyNoIdDto {
  id: string;
}

export interface GetAchievementNoIdDto {
  name: string;
  description: string | null;
  condition: string | null;
  titleId: string | null;
  trophyId: string | null;
  createdAt: string;
  title: TitleNoIdDto | null;
  trophy: TrophyNoIdDto | null;
}

export interface GetAchievementDto extends GetAchievementNoIdDto {
  id: string;
}

export interface AchievementDto {
  id: string;
  name: string;
  description: string | null;
  condition: string | null;
  titleId: string | null;
  trophyId: string | null;
  createdAt: string;
}

export interface AchievementCreateDto {
  name: string;
  description?: string | null;
  condition?: string | null;
  titleId?: string | null;
  trophyId?: string | null;
  createdAt?: string;
}

export interface AchievementUpdateDto {
  name: string;
  description: string | null;
  condition: string | null;
  titleId: string | null;
  trophyId: string | null;
  createdAt: string;
}

export interface GetUserAchievementDto {
  userId: string;
  achievementId: string;
  unlockedAt: string;
  achievement: GetAchievementNoIdDto;
}

export interface UserAchievementDto {
  userId: string;
  achievementId: string;
  unlockedAt: string;
}

export interface AchievementGiveRevokeQueryParams {
  userId?: string;
  tagId?: string;
  email?: string;
  achievementId: string;
}

export interface GetTotalAllAchievementCountDto {
  totalCount: number;
}

export interface GetTotalUserAchievementCountDto {
  totalCount: number;
}

// ==========================================
// Main Component
// ==========================================

export default function SysAdminAchievementManagementPage() {
  // Auth & Role State
  const [currentUser, setCurrentUser] = useState<GetUserProfileDto | null>(null);
  const [roleLoading, setRoleLoading] = useState<boolean>(true);
  const [accessDenied, setAccessDenied] = useState<boolean>(false);

  // Derived Role Permissions based on OpenAPI Spec
  const userRole: UserRole | null = currentUser?.role ?? null;
  // ADMIN, DEVELOPER, and EDITOR can view the page, create, and update achievements
  const canViewAndEdit =
    userRole === "ADMIN" || userRole === "DEVELOPER" || userRole === "EDITOR";
  // Only ADMIN and DEVELOPER can give, revoke, or delete achievements
  const canGiveRevokeOrDelete =
    userRole === "ADMIN" || userRole === "DEVELOPER";

  // Data & Pagination State
  const [achievements, setAchievements] = useState<GetAchievementDto[]>([]);
  const [totalCount, setTotalCount] = useState<number>(0);
  const [limit, setLimit] = useState<number>(10);
  const [offset, setOffset] = useState<number>(0);
  const [loading, setLoading] = useState<boolean>(true);

  // Auxiliary Options for Dropdowns (Titles & Trophies)
  const [availableTitles, setAvailableTitles] = useState<TitleDto[]>([]);
  const [availableTrophies, setAvailableTrophies] = useState<TrophyDto[]>([]);

  // Lookup State (By Achievement ID or By User ID)
  const [lookupMode, setLookupMode] = useState<"achievementId" | "userId">(
    "achievementId"
  );
  const [lookupQuery, setLookupQuery] = useState<string>("");
  const [lookupLoading, setLookupLoading] = useState<boolean>(false);

  // Inspected Achievement Drawer State
  const [inspectedAchievement, setInspectedAchievement] =
    useState<GetAchievementDto | null>(null);

  // Inspected User Achievements Drawer State
  const [inspectedUserId, setInspectedUserId] = useState<string | null>(null);
  const [userAchievements, setUserAchievements] = useState<
    GetUserAchievementDto[]
  >([]);
  const [userAchievementTotalCount, setUserAchievementTotalCount] =
    useState<number>(0);

  // Modals State
  const [isCreateModalOpen, setIsCreateModalOpen] = useState<boolean>(false);
  const [achievementToEdit, setAchievementToEdit] =
    useState<GetAchievementDto | null>(null);
  const [achievementToDelete, setAchievementToDelete] =
    useState<GetAchievementDto | null>(null);
  const [isGiveRevokeModalOpen, setIsGiveRevokeModalOpen] =
    useState<boolean>(false);

  // Create Form State (AchievementCreateDto)
  const [createForm, setCreateForm] = useState<AchievementCreateDto>({
    name: "",
    description: "",
    condition: "",
    titleId: "",
    trophyId: "",
  });

  // Edit Form State (AchievementUpdateDto)
  const [editForm, setEditForm] = useState<AchievementUpdateDto>({
    name: "",
    description: null,
    condition: null,
    titleId: null,
    trophyId: null,
    createdAt: "",
  });

  // Give / Revoke Form State (matches OpenAPI query parameters: userId, tagId, email, achievementId)
  const [grantMode, setGrantMode] = useState<"give" | "revoke">("give");
  const [grantTargetType, setGrantTargetType] = useState<
    "userId" | "tagId" | "email"
  >("userId");
  const [grantUserId, setGrantUserId] = useState<string>("");
  const [grantTagId, setGrantTagId] = useState<string>("");
  const [grantEmail, setGrantEmail] = useState<string>("");
  const [grantAchievementId, setGrantAchievementId] = useState<string>("");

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
    return headers;
  }, []);

  // ==========================================
  // 0. Fetch User Profile First (Role Guard)
  // ==========================================
  useEffect(() => {
    let isMounted = true;

    const verifyRole = async () => {
      setRoleLoading(true);
      try {
        const res = await fetch("/api/user/profile", {
          method: "GET",
          headers: getHeaders(),
        });

        if (!res.ok) {
          if (isMounted) {
            setAccessDenied(true);
            setLoading(false);
          }
          return;
        }

        const profile: GetUserProfileDto = await res.json();
        if (isMounted) {
          setCurrentUser(profile);
          const allowed =
            profile.role === "ADMIN" ||
            profile.role === "DEVELOPER" ||
            profile.role === "EDITOR";
          if (!allowed) {
            setAccessDenied(true);
            setLoading(false);
          }
        }
      } catch {
        if (isMounted) {
          setAccessDenied(true);
          setLoading(false);
        }
      } finally {
        if (isMounted) {
          setRoleLoading(false);
        }
      }
    };

    verifyRole();

    return () => {
      isMounted = false;
    };
  }, [getHeaders]);

  // ==========================================
  // API Handlers
  // ==========================================

  // 1. Fetch Achievements (GET /api/achievements/dev/all) & Total Count (GET /api/achievements/allTotalCount)
  // Guarded by `canViewAndEdit` (ADMIN, DEVELOPER, EDITOR)
  const fetchAchievementsAndCount = useCallback(async () => {
    if (!canViewAndEdit) return;
    setLoading(true);
    try {
      const [achRes, countRes] = await Promise.all([
        fetch(`/api/achievements/dev/all?limit=${limit}&offset=${offset}`, {
          method: "GET",
          headers: getHeaders(),
        }),
        fetch(`/api/achievements/allTotalCount`, {
          method: "GET",
          headers: getHeaders(),
        }),
      ]);

      if (!achRes.ok) {
        showToast(
          "error",
          `Failed to fetch achievements (HTTP ${achRes.status})`
        );
        return;
      }

      const achData: GetAchievementDto[] = await achRes.json();
      setAchievements(achData);

      if (countRes.ok) {
        const countData: GetTotalAllAchievementCountDto = await countRes.json();
        setTotalCount(countData.totalCount);
      }
    } catch {
      showToast("error", "Error connecting to backend service.");
    } finally {
      setLoading(false);
    }
  }, [canViewAndEdit, limit, offset, getHeaders, showToast]);

  // Fetch Auxiliary Titles & Trophies for easy linking
  // Both /api/title/all and /api/trophies/dev/all are accessible to ADMIN, DEVELOPER, EDITOR
  const fetchTitlesAndTrophies = useCallback(async () => {
    if (!canViewAndEdit) return;
    try {
      const [titlesRes, trophiesRes] = await Promise.all([
        fetch(`/api/title/all`, { method: "GET", headers: getHeaders() }),
        fetch(`/api/trophies/dev/all?limit=100&offset=0`, {
          method: "GET",
          headers: getHeaders(),
        }),
      ]);

      if (titlesRes.ok) {
        const titlesData: TitleDto[] = await titlesRes.json();
        setAvailableTitles(titlesData);
      }
      if (trophiesRes.ok) {
        const trophiesData: TrophyDto[] = await trophiesRes.json();
        setAvailableTrophies(trophiesData);
      }
    } catch {
      // Silently ignore network errors on auxiliary dropdown data
    }
  }, [canViewAndEdit, getHeaders]);

  useEffect(() => {
    if (!roleLoading && canViewAndEdit) {
      fetchAchievementsAndCount();
    }
  }, [roleLoading, canViewAndEdit, fetchAchievementsAndCount]);

  useEffect(() => {
    if (!roleLoading && canViewAndEdit) {
      fetchTitlesAndTrophies();
    }
  }, [roleLoading, canViewAndEdit, fetchTitlesAndTrophies]);

  // 2. Lookup Handler (Achievement by ID OR User's Achievements by User ID)
  const handleLookup = async (
    e?: React.FormEvent,
    overrideMode?: "achievementId" | "userId",
    overrideValue?: string
  ) => {
    if (e) e.preventDefault();
    if (!canViewAndEdit) return;

    const mode = overrideMode || lookupMode;
    const query = (overrideValue ?? lookupQuery).trim();

    if (!query) {
      showToast(
        "error",
        `Please enter a valid ${
          mode === "achievementId" ? "Achievement UUID" : "User UUID"
        }`
      );
      return;
    }

    setLookupLoading(true);
    try {
      if (mode === "achievementId") {
        const params = new URLSearchParams({ achievementId: query });
        const res = await fetch(
          `/api/achievements/find?${params.toString()}`,
          {
            method: "GET",
            headers: getHeaders(),
          }
        );

        if (!res.ok) {
          showToast("error", `Achievement lookup failed (HTTP ${res.status})`);
          return;
        }

        const data: GetAchievementDto = await res.json();
        setInspectedAchievement(data);
      } else {
        const params = new URLSearchParams({
          userId: query,
          limit: "50",
          offset: "0",
        });
        const countParams = new URLSearchParams({ userId: query });

        const [listRes, countRes] = await Promise.all([
          fetch(`/api/achievements?${params.toString()}`, {
            method: "GET",
            headers: getHeaders(),
          }),
          fetch(`/api/achievements/totalUserCount?${countParams.toString()}`, {
            method: "GET",
            headers: getHeaders(),
          }),
        ]);

        if (!listRes.ok) {
          showToast(
            "error",
            `Failed to fetch user achievements (HTTP ${listRes.status})`
          );
          return;
        }

        const listData: GetUserAchievementDto[] = await listRes.json();
        setUserAchievements(listData);

        if (countRes.ok) {
          const countData: GetTotalUserAchievementCountDto =
            await countRes.json();
          setUserAchievementTotalCount(countData.totalCount);
        } else {
          setUserAchievementTotalCount(listData.length);
        }

        setInspectedUserId(query);
      }
    } catch {
      showToast("error", "Lookup request failed.");
    } finally {
      setLookupLoading(false);
    }
  };

  // 3. Create Achievement (POST /api/achievements/dev/create)
  // Allowed for ADMIN, DEVELOPER, and EDITOR
  const handleCreateAchievement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canViewAndEdit) {
      showToast("error", "Insufficient role permissions.");
      return;
    }

    if (!createForm.name.trim()) {
      showToast("error", "Achievement name is required.");
      return;
    }

    setSubmitting(true);
    const payload: AchievementCreateDto = {
      name: createForm.name.trim(),
      description: createForm.description?.trim() || null,
      condition: createForm.condition?.trim() || null,
      titleId: createForm.titleId?.trim() || null,
      trophyId: createForm.trophyId?.trim() || null,
      createdAt: new Date().toISOString(),
    };

    try {
      const res = await fetch(`/api/achievements/dev/create`, {
        method: "POST",
        headers: getHeaders(),
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        showToast("error", `Failed to create achievement (HTTP ${res.status})`);
        return;
      }

      showToast("success", "Achievement created successfully.");
      setIsCreateModalOpen(false);
      setCreateForm({
        name: "",
        description: "",
        condition: "",
        titleId: "",
        trophyId: "",
      });
      fetchAchievementsAndCount();
    } catch {
      showToast("error", "Error creating achievement.");
    } finally {
      setSubmitting(false);
    }
  };

  // 4. Open Edit Modal & Update Achievement (PATCH /api/achievements/dev/update?achievementId=...)
  // Allowed for ADMIN, DEVELOPER, and EDITOR
  const openEditModal = (ach: GetAchievementDto) => {
    if (!canViewAndEdit) return;
    setAchievementToEdit(ach);
    setEditForm({
      name: ach.name,
      description: ach.description ?? "",
      condition: ach.condition ?? "",
      titleId: ach.titleId ?? "",
      trophyId: ach.trophyId ?? "",
      createdAt: ach.createdAt,
    });
  };

  const handleUpdateAchievement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!achievementToEdit || !canViewAndEdit) return;

    if (!editForm.name.trim()) {
      showToast("error", "Achievement name is required.");
      return;
    }

    setSubmitting(true);
    const payload: AchievementUpdateDto = {
      name: editForm.name.trim(),
      description: editForm.description?.trim() || null,
      condition: editForm.condition?.trim() || null,
      titleId: editForm.titleId?.trim() || null,
      trophyId: editForm.trophyId?.trim() || null,
      createdAt: editForm.createdAt || new Date().toISOString(),
    };

    try {
      const params = new URLSearchParams({
        achievementId: achievementToEdit.id,
      });
      const res = await fetch(
        `/api/achievements/dev/update?${params.toString()}`,
        {
          method: "PATCH",
          headers: getHeaders(),
          body: JSON.stringify(payload),
        }
      );

      if (!res.ok) {
        showToast("error", `Failed to update achievement (HTTP ${res.status})`);
        return;
      }

      const updated: GetAchievementDto = await res.json();
      setAchievements((prev) =>
        prev.map((item) => (item.id === updated.id ? updated : item))
      );
      if (inspectedAchievement?.id === updated.id) {
        setInspectedAchievement(updated);
      }

      showToast("success", "Achievement updated successfully.");
      setAchievementToEdit(null);
    } catch {
      showToast("error", "Error updating achievement.");
    } finally {
      setSubmitting(false);
    }
  };

  // 5. Delete Achievement (DELETE /api/achievements/dev/delete?achievementId=...)
  // Allowed ONLY for ADMIN and DEVELOPER
  const handleDeleteAchievement = async () => {
    if (!achievementToDelete || !canGiveRevokeOrDelete) {
      showToast(
        "error",
        "Only ADMIN and DEVELOPER roles can delete achievements."
      );
      return;
    }
    setSubmitting(true);
    try {
      const params = new URLSearchParams({
        achievementId: achievementToDelete.id,
      });
      const res = await fetch(
        `/api/achievements/dev/delete?${params.toString()}`,
        {
          method: "DELETE",
        }
      );

      if (!res.ok) {
        showToast("error", `Delete failed (HTTP ${res.status})`);
        return;
      }

      showToast("success", "Achievement permanently deleted.");
      setAchievementToDelete(null);
      if (inspectedAchievement?.id === achievementToDelete.id) {
        setInspectedAchievement(null);
      }
      fetchAchievementsAndCount();
    } catch {
      showToast("error", "Failed to delete achievement.");
    } finally {
      setSubmitting(false);
    }
  };

  // 6. Give or Revoke User Achievement
  // OpenAPI Spec:
  // POST /api/achievements/dev/give?userId=...&tagId=...&email=...&achievementId=... -> 201 UserAchievementDto
  // DELETE /api/achievements/dev/revoke?userId=...&tagId=...&email=...&achievementId=... -> 200 UserAchievementDto
  // Allowed ONLY for ADMIN and DEVELOPER
  const buildGiveRevokeSearchParams = (
    queryParams: AchievementGiveRevokeQueryParams
  ) => {
    const params = new URLSearchParams();
    if (queryParams.userId?.trim()) {
      params.set("userId", queryParams.userId.trim());
    }
    if (queryParams.tagId?.trim()) {
      params.set("tagId", queryParams.tagId.trim());
    }
    if (queryParams.email?.trim()) {
      params.set("email", queryParams.email.trim());
    }
    params.set("achievementId", queryParams.achievementId.trim());
    return params;
  };

  const handleGiveOrRevoke = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canGiveRevokeOrDelete) {
      showToast(
        "error",
        "Only ADMIN and DEVELOPER roles can give or revoke achievements."
      );
      return;
    }

    const aId = grantAchievementId.trim();
    const uId = grantTargetType === "userId" ? grantUserId.trim() : "";
    const tId = grantTargetType === "tagId" ? grantTagId.trim() : "";
    const uEmail = grantTargetType === "email" ? grantEmail.trim() : "";

    if (!aId) {
      showToast("error", "Achievement ID is required.");
      return;
    }

    if (!uId && !tId && !uEmail) {
      showToast(
        "error",
        "Please provide a target User ID, Tag ID, or Email."
      );
      return;
    }

    setSubmitting(true);
    try {
      const params = buildGiveRevokeSearchParams({
        userId: uId || undefined,
        tagId: tId || undefined,
        email: uEmail || undefined,
        achievementId: aId,
      });

      const endpoint =
        grantMode === "give"
          ? `/api/achievements/dev/give?${params.toString()}`
          : `/api/achievements/dev/revoke?${params.toString()}`;

      const res = await fetch(endpoint, {
        method: grantMode === "give" ? "POST" : "DELETE",
      });

      if (!res.ok) {
        showToast(
          "error",
          `Failed to ${grantMode} achievement (HTTP ${res.status})`
        );
        return;
      }

      const result: UserAchievementDto = await res.json();
      const targetLabel = result?.userId || uId || tId || uEmail;

      showToast(
        "success",
        grantMode === "give"
          ? `Granted achievement (${result.achievementId}) to user ${targetLabel}.`
          : `Revoked achievement (${result.achievementId}) from user ${targetLabel}.`
      );
      setIsGiveRevokeModalOpen(false);

      // Refresh User Achievements Drawer if currently viewing that user
      if (
        inspectedUserId &&
        (inspectedUserId === uId || inspectedUserId === result?.userId)
      ) {
        handleLookup(undefined, "userId", inspectedUserId);
      }
    } catch {
      showToast("error", `Error during ${grantMode} operation.`);
    } finally {
      setSubmitting(false);
    }
  };

  // Direct Revoke Helper inside User Drawer (Only ADMIN & DEVELOPER)
  const handleQuickRevokeFromUser = async (
    userId: string,
    achievementId: string
  ) => {
    if (!canGiveRevokeOrDelete) return;
    try {
      const params = buildGiveRevokeSearchParams({ userId, achievementId });
      const res = await fetch(
        `/api/achievements/dev/revoke?${params.toString()}`,
        {
          method: "DELETE",
        }
      );

      if (!res.ok) {
        showToast("error", `Revoke failed (HTTP ${res.status})`);
        return;
      }

      const revokedData: UserAchievementDto = await res.json();
      showToast(
        "success",
        `Achievement ${revokedData.achievementId} revoked from user.`
      );
      handleLookup(undefined, "userId", userId);
    } catch {
      showToast("error", "Could not revoke achievement.");
    }
  };

  // ==========================================
  // Pagination & Metrics Calculation
  // ==========================================
  const currentPage = Math.floor(offset / limit) + 1;
  const totalPages = Math.max(1, Math.ceil(totalCount / limit));
  const linkedTitlesCount = achievements.filter((a) => Boolean(a.titleId)).length;
  const linkedTrophiesCount = achievements.filter((a) =>
    Boolean(a.trophyId)
  ).length;

  // ==========================================
  // Role Verification Loading / Access Denied Views
  // ==========================================
  if (roleLoading) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center font-sans">
        <div className="text-sm text-slate-400 animate-pulse">
          Verifying SysAdmin permissions...
        </div>
      </div>
    );
  }

  if (accessDenied || !canViewAndEdit) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-4 font-sans">
        <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-md w-full p-6 text-center space-y-3 shadow-2xl">
          <div className="text-rose-400 text-lg font-bold">Access Restricted</div>
          <p className="text-xs text-slate-400">
            You need <span className="text-slate-200 font-semibold">ADMIN</span>,{" "}
            <span className="text-slate-200 font-semibold">DEVELOPER</span>, or{" "}
            <span className="text-slate-200 font-semibold">EDITOR</span> role to
            access SysAdmin Achievement Management.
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
              SysAdmin Achievement Management
            </h1>
            {userRole && (
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-indigo-500/10 text-indigo-300 border border-indigo-500/30">
                {userRole}
              </span>
            )}
          </div>

          <div className="flex items-center gap-3">
            {canGiveRevokeOrDelete && (
              <button
                onClick={() => {
                  setGrantMode("give");
                  setIsGiveRevokeModalOpen(true);
                }}
                className="px-4 py-2 rounded-lg text-sm font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition flex items-center gap-2"
              >
                <span>★</span> Give / Revoke User Achievement
              </button>
            )}
            <button
              onClick={() => setIsCreateModalOpen(true)}
              className="px-4 py-2 rounded-lg text-sm font-semibold bg-indigo-600 hover:bg-indigo-500 text-white shadow-lg shadow-indigo-600/20 transition flex items-center gap-2"
            >
              <span>+</span> Create Achievement
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        {/* Metrics & Quick Lookup Row */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Metric Cards */}
          <div className="lg:col-span-5 grid grid-cols-2 gap-4">
            <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-5 flex flex-col justify-between">
              <span className="text-xs font-medium text-slate-400 uppercase tracking-wider">
                Total Achievements
              </span>
              <div className="mt-2 flex items-baseline justify-between">
                <span className="text-3xl font-extrabold text-white">
                  {totalCount}
                </span>
                <span className="text-xs text-slate-500 font-mono">
                  /achievements/allTotalCount
                </span>
              </div>
            </div>

            <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-5 flex flex-col justify-between">
              <span className="text-xs font-medium text-slate-400 uppercase tracking-wider">
                Page Reward Links
              </span>
              <div className="mt-2 flex items-center gap-4 text-xs">
                <span className="text-amber-400 font-semibold">
                  ★ {linkedTitlesCount} Titles
                </span>
                <span className="text-purple-400 font-semibold">
                  🏆 {linkedTrophiesCount} Trophies
                </span>
              </div>
            </div>
          </div>

          {/* Lookup Bar (/achievements/find OR /achievements?userId=...) */}
          <div className="lg:col-span-7 bg-slate-900/70 border border-slate-800 rounded-2xl p-5">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-medium text-slate-400 uppercase tracking-wider">
                Achievement & User Lookup
              </span>
              <span className="text-[11px] text-slate-500 font-mono">
                {lookupMode === "achievementId"
                  ? "GET /api/achievements/find"
                  : "GET /api/achievements?userId="}
              </span>
            </div>
            <form
              onSubmit={handleLookup}
              className="flex flex-col sm:flex-row gap-2"
            >
              <select
                value={lookupMode}
                onChange={(e) =>
                  setLookupMode(e.target.value as "achievementId" | "userId")
                }
                className="px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-sm text-slate-200 focus:outline-none focus:border-indigo-500"
              >
                <option value="achievementId">
                  By Achievement ID (?achievementId=)
                </option>
                <option value="userId">User Achievements (?userId=)</option>
              </select>
              <input
                type="text"
                value={lookupQuery}
                onChange={(e) => setLookupQuery(e.target.value)}
                placeholder={
                  lookupMode === "achievementId"
                    ? "Enter Achievement UUID (e.g. 01a22182-...)"
                    : "Enter User UUID to inspect unlocked achievements"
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
        </div>

        {/* Achievements Table Card (GET /api/achievements/dev/all) */}
        <div className="bg-slate-900/70 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
          <div className="px-6 py-4 border-b border-slate-800 flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-semibold text-white">
                Achievements List
              </h2>
              <p className="text-xs text-slate-400">
                <code className="text-indigo-400">
                  GET /api/achievements/dev/all?limit={limit}&offset={offset}
                </code>
              </p>
            </div>

            <div className="flex items-center gap-3">
              <label className="text-xs text-slate-400">Limit:</label>
              <select
                value={limit}
                onChange={(e) => {
                  setLimit(Number(e.target.value));
                  setOffset(0);
                }}
                className="bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1 text-xs text-slate-200"
              >
                <option value={5}>5</option>
                <option value={10}>10</option>
                <option value={25}>25</option>
                <option value={50}>50</option>
              </select>
              <button
                onClick={fetchAchievementsAndCount}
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
                  <th className="py-3.5 px-6">Achievement & Description</th>
                  <th className="py-3.5 px-4">UUID</th>
                  <th className="py-3.5 px-4">Trigger Condition</th>
                  <th className="py-3.5 px-4">Linked Title / Trophy</th>
                  <th className="py-3.5 px-4">Created At</th>
                  <th className="py-3.5 px-6 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 text-sm">
                {loading ? (
                  <tr>
                    <td colSpan={6} className="py-12 text-center text-slate-400">
                      Fetching achievements from API...
                    </td>
                  </tr>
                ) : achievements.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-12 text-center text-slate-400">
                      No achievements returned from API.
                    </td>
                  </tr>
                ) : (
                  achievements.map((ach) => (
                    <tr
                      key={ach.id}
                      className="hover:bg-slate-800/30 transition"
                    >
                      {/* Name + Description */}
                      <td className="py-4 px-6">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-xl bg-indigo-500/10 border border-indigo-500/30 flex-shrink-0 flex items-center justify-center text-sm font-bold text-indigo-400">
                            {ach.trophy?.imageUrl ? (
                              <img
                                src={ach.trophy.imageUrl}
                                alt={ach.name}
                                className="w-full h-full object-cover rounded-xl"
                              />
                            ) : (
                              "★"
                            )}
                          </div>
                          <div>
                            <div className="font-semibold text-white">
                              {ach.name}
                            </div>
                            <div className="text-xs text-slate-400 max-w-[240px] truncate">
                              {ach.description || (
                                <span className="italic text-slate-600">
                                  No description
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* UUID */}
                      <td className="py-4 px-4">
                        <div
                          className="font-mono text-xs text-indigo-300 truncate max-w-[150px]"
                          title={ach.id}
                        >
                          {ach.id}
                        </div>
                      </td>

                      {/* Condition */}
                      <td className="py-4 px-4">
                        {ach.condition ? (
                          <span className="inline-block text-xs font-mono bg-slate-950 border border-slate-800 text-emerald-300 px-2.5 py-1 rounded-lg max-w-[220px] truncate">
                            {ach.condition}
                          </span>
                        ) : (
                          <span className="text-xs text-slate-500 italic">
                            No condition set
                          </span>
                        )}
                      </td>

                      {/* Linked Title & Trophy */}
                      <td className="py-4 px-4">
                        <div className="space-y-1">
                          {ach.title || ach.titleId ? (
                            <div className="flex items-center gap-1.5">
                              <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-300 border border-amber-500/30 truncate max-w-[180px]">
                                ★ Title: {ach.title?.name || ach.titleId}
                              </span>
                            </div>
                          ) : null}
                          {ach.trophy || ach.trophyId ? (
                            <div className="flex items-center gap-1.5">
                              <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-purple-500/10 text-purple-300 border border-purple-500/30 truncate max-w-[180px]">
                                🏆 Trophy: {ach.trophy?.name || ach.trophyId}
                              </span>
                            </div>
                          ) : null}
                          {!ach.title &&
                            !ach.titleId &&
                            !ach.trophy &&
                            !ach.trophyId && (
                              <span className="text-xs text-slate-500 italic">
                                None linked
                              </span>
                            )}
                        </div>
                      </td>

                      {/* Created At */}
                      <td className="py-4 px-4 text-xs text-slate-400 whitespace-nowrap">
                        {new Date(ach.createdAt).toLocaleDateString(undefined, {
                          year: "numeric",
                          month: "short",
                          day: "2-digit",
                        })}
                      </td>

                      {/* Actions */}
                      <td className="py-4 px-6 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => setInspectedAchievement(ach)}
                            className="px-2.5 py-1 rounded-lg text-xs font-medium bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition"
                          >
                            Inspect
                          </button>
                          {canGiveRevokeOrDelete && (
                            <>
                              <button
                                onClick={() => {
                                  setGrantMode("give");
                                  setGrantAchievementId(ach.id);
                                  setIsGiveRevokeModalOpen(true);
                                }}
                                className="px-2.5 py-1 rounded-lg text-xs font-medium bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-300 border border-emerald-500/20 transition"
                              >
                                Give
                              </button>
                              <button
                                onClick={() => {
                                  setGrantMode("revoke");
                                  setGrantAchievementId(ach.id);
                                  setIsGiveRevokeModalOpen(true);
                                }}
                                className="px-2.5 py-1 rounded-lg text-xs font-medium bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 border border-amber-500/20 transition"
                              >
                                Revoke
                              </button>
                            </>
                          )}
                          <button
                            onClick={() => openEditModal(ach)}
                            className="px-2.5 py-1 rounded-lg text-xs font-medium bg-indigo-500/10 hover:bg-indigo-500/20 text-indigo-300 border border-indigo-500/20 transition"
                          >
                            Edit
                          </button>
                          {canGiveRevokeOrDelete && (
                            <button
                              onClick={() => setAchievementToDelete(ach)}
                              className="px-2.5 py-1 rounded-lg text-xs font-medium bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/20 transition"
                            >
                              Delete
                            </button>
                          )}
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
              Offset <span className="text-white font-medium">{offset}</span> •{" "}
              Showing{" "}
              <span className="text-white font-medium">
                {achievements.length}
              </span>{" "}
              of <span className="text-white font-medium">{totalCount}</span>{" "}
              total achievements
            </div>
            <div className="flex items-center gap-2">
              <button
                disabled={offset === 0}
                onClick={() => setOffset(Math.max(0, offset - limit))}
                className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 disabled:opacity-40 disabled:pointer-events-none"
              >
                Previous
              </button>
              <span className="px-2">
                Page {currentPage} of {totalPages}
              </span>
              <button
                disabled={offset + limit >= totalCount}
                onClick={() => setOffset(offset + limit)}
                className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 disabled:opacity-40 disabled:pointer-events-none"
              >
                Next
              </button>
            </div>
          </div>
        </div>
      </main>

      {/* ==========================================
          MODAL 1: Create Achievement (POST /api/achievements/dev/create)
          Allowed: ADMIN, DEVELOPER, EDITOR
          ========================================== */}
      {isCreateModalOpen && canViewAndEdit && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-lg w-full p-6 shadow-2xl">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-lg font-bold text-white">
                  Create New Achievement
                </h3>
                <p className="text-xs text-slate-400 font-mono">
                  POST /api/achievements/dev/create
                </p>
              </div>
              <button
                onClick={() => setIsCreateModalOpen(false)}
                className="text-slate-400 hover:text-white"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateAchievement} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  Achievement Name <span className="text-rose-400">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={createForm.name}
                  onChange={(e) =>
                    setCreateForm({ ...createForm, name: e.target.value })
                  }
                  placeholder="e.g. Get High"
                  className="w-full px-3.5 py-2 bg-slate-950 border border-slate-800 rounded-xl text-sm text-white focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  Description <span className="text-slate-500">(optional)</span>
                </label>
                <input
                  type="text"
                  value={createForm.description || ""}
                  onChange={(e) =>
                    setCreateForm({
                      ...createForm,
                      description: e.target.value,
                    })
                  }
                  placeholder="e.g. Am i High?"
                  className="w-full px-3.5 py-2 bg-slate-950 border border-slate-800 rounded-xl text-sm text-white focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  Trigger Condition{" "}
                  <span className="text-slate-500">(optional)</span>
                </label>
                <input
                  type="text"
                  value={createForm.condition || ""}
                  onChange={(e) =>
                    setCreateForm({ ...createForm, condition: e.target.value })
                  }
                  placeholder="e.g. won by high cards 100 times"
                  className="w-full px-3.5 py-2 bg-slate-950 border border-slate-800 rounded-xl text-sm text-white focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    Linked Title ID{" "}
                    <span className="text-slate-500">(optional)</span>
                  </label>
                  {availableTitles.length > 0 && (
                    <select
                      value={createForm.titleId || ""}
                      onChange={(e) =>
                        setCreateForm({
                          ...createForm,
                          titleId: e.target.value,
                        })
                      }
                      className="w-full mb-1.5 px-3 py-1.5 bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-300 focus:outline-none focus:border-indigo-500"
                    >
                      <option value="">-- Select from Titles --</option>
                      {availableTitles.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.name} ({t.id.slice(0, 8)}...)
                        </option>
                      ))}
                    </select>
                  )}
                  <input
                    type="text"
                    value={createForm.titleId || ""}
                    onChange={(e) =>
                      setCreateForm({ ...createForm, titleId: e.target.value })
                    }
                    placeholder="Title UUID"
                    className="w-full px-3.5 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs font-mono text-white focus:outline-none focus:border-indigo-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    Linked Trophy ID{" "}
                    <span className="text-slate-500">(optional)</span>
                  </label>
                  {availableTrophies.length > 0 && (
                    <select
                      value={createForm.trophyId || ""}
                      onChange={(e) =>
                        setCreateForm({
                          ...createForm,
                          trophyId: e.target.value,
                        })
                      }
                      className="w-full mb-1.5 px-3 py-1.5 bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-300 focus:outline-none focus:border-indigo-500"
                    >
                      <option value="">-- Select from Trophies --</option>
                      {availableTrophies.map((tr) => (
                        <option key={tr.id} value={tr.id}>
                          {tr.name} ({tr.id.slice(0, 8)}...)
                        </option>
                      ))}
                    </select>
                  )}
                  <input
                    type="text"
                    value={createForm.trophyId || ""}
                    onChange={(e) =>
                      setCreateForm({ ...createForm, trophyId: e.target.value })
                    }
                    placeholder="Trophy UUID"
                    className="w-full px-3.5 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs font-mono text-white focus:outline-none focus:border-indigo-500"
                  />
                </div>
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
                  {submitting ? "Creating..." : "Create Achievement"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ==========================================
          MODAL 2: Edit Achievement (PATCH /api/achievements/dev/update)
          Allowed: ADMIN, DEVELOPER, EDITOR
          ========================================== */}
      {achievementToEdit && canViewAndEdit && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-lg w-full p-6 shadow-2xl">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-lg font-bold text-white">
                  Update Achievement
                </h3>
                <p className="text-xs text-slate-400 font-mono">
                  PATCH /api/achievements/dev/update?achievementId=
                  {achievementToEdit.id}
                </p>
              </div>
              <button
                onClick={() => setAchievementToEdit(null)}
                className="text-slate-400 hover:text-white"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleUpdateAchievement} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  Achievement Name <span className="text-rose-400">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={editForm.name}
                  onChange={(e) =>
                    setEditForm({ ...editForm, name: e.target.value })
                  }
                  className="w-full px-3.5 py-2 bg-slate-950 border border-slate-800 rounded-xl text-sm text-white focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  Description
                </label>
                <input
                  type="text"
                  value={editForm.description || ""}
                  onChange={(e) =>
                    setEditForm({ ...editForm, description: e.target.value })
                  }
                  className="w-full px-3.5 py-2 bg-slate-950 border border-slate-800 rounded-xl text-sm text-white focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  Trigger Condition
                </label>
                <input
                  type="text"
                  value={editForm.condition || ""}
                  onChange={(e) =>
                    setEditForm({ ...editForm, condition: e.target.value })
                  }
                  className="w-full px-3.5 py-2 bg-slate-950 border border-slate-800 rounded-xl text-sm text-white focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    Linked Title ID
                  </label>
                  {availableTitles.length > 0 && (
                    <select
                      value={editForm.titleId || ""}
                      onChange={(e) =>
                        setEditForm({ ...editForm, titleId: e.target.value })
                      }
                      className="w-full mb-1.5 px-3 py-1.5 bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-300 focus:outline-none focus:border-indigo-500"
                    >
                      <option value="">-- Unlinked (None) --</option>
                      {availableTitles.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.name} ({t.id.slice(0, 8)}...)
                        </option>
                      ))}
                    </select>
                  )}
                  <input
                    type="text"
                    value={editForm.titleId || ""}
                    onChange={(e) =>
                      setEditForm({ ...editForm, titleId: e.target.value })
                    }
                    placeholder="Title UUID or leave empty"
                    className="w-full px-3.5 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs font-mono text-white focus:outline-none focus:border-indigo-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    Linked Trophy ID
                  </label>
                  {availableTrophies.length > 0 && (
                    <select
                      value={editForm.trophyId || ""}
                      onChange={(e) =>
                        setEditForm({ ...editForm, trophyId: e.target.value })
                      }
                      className="w-full mb-1.5 px-3 py-1.5 bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-300 focus:outline-none focus:border-indigo-500"
                    >
                      <option value="">-- Unlinked (None) --</option>
                      {availableTrophies.map((tr) => (
                        <option key={tr.id} value={tr.id}>
                          {tr.name} ({tr.id.slice(0, 8)}...)
                        </option>
                      ))}
                    </select>
                  )}
                  <input
                    type="text"
                    value={editForm.trophyId || ""}
                    onChange={(e) =>
                      setEditForm({ ...editForm, trophyId: e.target.value })
                    }
                    placeholder="Trophy UUID or leave empty"
                    className="w-full px-3.5 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs font-mono text-white focus:outline-none focus:border-indigo-500"
                  />
                </div>
              </div>

              <div className="pt-2 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setAchievementToEdit(null)}
                  className="px-4 py-2 rounded-xl text-sm text-slate-300 hover:bg-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 rounded-xl text-sm font-semibold bg-indigo-600 hover:bg-indigo-500 text-white disabled:opacity-50"
                >
                  {submitting ? "Saving..." : "Save Changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ==========================================
          MODAL 3: Delete Confirmation (DELETE /api/achievements/dev/delete)
          Allowed ONLY: ADMIN, DEVELOPER
          ========================================== */}
      {achievementToDelete && canGiveRevokeOrDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-md w-full p-6 shadow-2xl">
            <h3 className="text-lg font-bold text-white">Delete Achievement</h3>
            <p className="text-xs text-slate-400 mt-1 font-mono">
              DELETE /api/achievements/dev/delete?achievementId=
              {achievementToDelete.id}
            </p>
            <p className="text-sm text-slate-300 mt-4">
              Are you sure you want to permanently delete{" "}
              <span className="font-semibold text-white">
                {achievementToDelete.name}
              </span>
              ?
            </p>
            <div className="mt-6 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setAchievementToDelete(null)}
                className="px-4 py-2 rounded-xl text-sm text-slate-300 hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={handleDeleteAchievement}
                className="px-4 py-2 rounded-xl text-sm font-semibold bg-rose-600 hover:bg-rose-500 text-white disabled:opacity-50"
              >
                {submitting ? "Deleting..." : "Confirm Delete"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ==========================================
          MODAL 4: Give / Revoke User Achievement
          (POST /api/achievements/dev/give | DELETE /api/achievements/dev/revoke)
          Query Params: userId (optional), tagId (optional), email (optional), achievementId (required)
          Allowed ONLY: ADMIN, DEVELOPER
          ========================================== */}
      {isGiveRevokeModalOpen && canGiveRevokeOrDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-md w-full p-6 shadow-2xl">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-lg font-bold text-white">
                  {grantMode === "give"
                    ? "Give Achievement to User"
                    : "Revoke Achievement from User"}
                </h3>
                <p className="text-xs text-slate-400 font-mono">
                  {grantMode === "give"
                    ? "POST /api/achievements/dev/give"
                    : "DELETE /api/achievements/dev/revoke"}
                </p>
              </div>
              <button
                onClick={() => setIsGiveRevokeModalOpen(false)}
                className="text-slate-400 hover:text-white"
              >
                ✕
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2 p-1 bg-slate-950 rounded-xl border border-slate-800 mb-4">
              <button
                type="button"
                onClick={() => setGrantMode("give")}
                className={`py-1.5 text-xs font-semibold rounded-lg transition ${
                  grantMode === "give"
                    ? "bg-emerald-600 text-white"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                Give Achievement
              </button>
              <button
                type="button"
                onClick={() => setGrantMode("revoke")}
                className={`py-1.5 text-xs font-semibold rounded-lg transition ${
                  grantMode === "revoke"
                    ? "bg-rose-600 text-white"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                Revoke Achievement
              </button>
            </div>

            <form onSubmit={handleGiveOrRevoke} className="space-y-4">
              {/* Target User Identifier Selector (userId | tagId | email) */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-xs font-medium text-slate-300">
                    Target User Identifier{" "}
                    <span className="text-rose-400">*</span>
                  </label>
                  <span className="text-[11px] font-mono text-slate-500">
                    ?{grantTargetType}=
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-1.5 p-1 bg-slate-950 rounded-xl border border-slate-800 mb-2">
                  <button
                    type="button"
                    onClick={() => setGrantTargetType("userId")}
                    className={`py-1 text-xs font-medium rounded-lg transition ${
                      grantTargetType === "userId"
                        ? "bg-indigo-600 text-white"
                        : "text-slate-400 hover:text-white"
                    }`}
                  >
                    User ID
                  </button>
                  <button
                    type="button"
                    onClick={() => setGrantTargetType("tagId")}
                    className={`py-1 text-xs font-medium rounded-lg transition ${
                      grantTargetType === "tagId"
                        ? "bg-indigo-600 text-white"
                        : "text-slate-400 hover:text-white"
                    }`}
                  >
                    Tag ID
                  </button>
                  <button
                    type="button"
                    onClick={() => setGrantTargetType("email")}
                    className={`py-1 text-xs font-medium rounded-lg transition ${
                      grantTargetType === "email"
                        ? "bg-indigo-600 text-white"
                        : "text-slate-400 hover:text-white"
                    }`}
                  >
                    Email
                  </button>
                </div>

                {grantTargetType === "userId" && (
                  <input
                    type="text"
                    required
                    value={grantUserId}
                    onChange={(e) => setGrantUserId(e.target.value)}
                    placeholder="Target User UUID (e.g. 01a22182-...)"
                    className="w-full px-3.5 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs font-mono text-white focus:outline-none focus:border-indigo-500"
                  />
                )}

                {grantTargetType === "tagId" && (
                  <input
                    type="text"
                    required
                    value={grantTagId}
                    onChange={(e) => setGrantTagId(e.target.value)}
                    placeholder="Target User tagId (e.g. YYMMDD_0000)"
                    className="w-full px-3.5 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs font-mono text-white focus:outline-none focus:border-indigo-500"
                  />
                )}

                {grantTargetType === "email" && (
                  <input
                    type="email"
                    required
                    value={grantEmail}
                    onChange={(e) => setGrantEmail(e.target.value)}
                    placeholder="Target User email (e.g. user@example.com)"
                    className="w-full px-3.5 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs font-mono text-white focus:outline-none focus:border-indigo-500"
                  />
                )}
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-xs font-medium text-slate-300">
                    Achievement <span className="text-rose-400">*</span>
                  </label>
                  <span className="text-[11px] font-mono text-slate-500">
                    &achievementId=
                  </span>
                </div>
                {achievements.length > 0 && (
                  <select
                    value={grantAchievementId}
                    onChange={(e) => setGrantAchievementId(e.target.value)}
                    className="w-full mb-2 px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
                  >
                    <option value="">-- Select from current page --</option>
                    {achievements.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.name} ({a.id.slice(0, 8)}...)
                      </option>
                    ))}
                  </select>
                )}
                <input
                  type="text"
                  required
                  value={grantAchievementId}
                  onChange={(e) => setGrantAchievementId(e.target.value)}
                  placeholder="Achievement UUID"
                  className="w-full px-3.5 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs font-mono text-white focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsGiveRevokeModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-sm text-slate-300 hover:bg-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className={`px-4 py-2 rounded-xl text-sm font-semibold text-white disabled:opacity-50 ${
                    grantMode === "give"
                      ? "bg-emerald-600 hover:bg-emerald-500"
                      : "bg-rose-600 hover:bg-rose-500"
                  }`}
                >
                  {submitting
                    ? "Processing..."
                    : grantMode === "give"
                    ? "Grant Achievement"
                    : "Revoke Achievement"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ==========================================
          DRAWER 1: Inspected Single Achievement (GetAchievementDto)
          ========================================== */}
      {inspectedAchievement && (
        <div className="fixed inset-0 z-50 flex items-center justify-end bg-black/60 backdrop-blur-sm">
          <div className="bg-slate-900 border-l border-slate-800 h-full max-w-md w-full p-6 overflow-y-auto flex flex-col justify-between">
            <div className="space-y-6">
              <div className="flex items-center justify-between border-b border-slate-800 pb-4">
                <div>
                  <h3 className="text-lg font-bold text-white">
                    Achievement Details
                  </h3>
                  <p className="text-xs text-slate-400 font-mono">
                    GET /api/achievements/find
                  </p>
                </div>
                <button
                  onClick={() => setInspectedAchievement(null)}
                  className="text-slate-400 hover:text-white text-sm"
                >
                  ✕
                </button>
              </div>

              {/* Achievement Banner Card */}
              <div className="rounded-2xl p-5 border bg-gradient-to-br from-indigo-950/60 via-slate-900 to-slate-950 border-indigo-500/30">
                <div className="flex items-center gap-4">
                  <div className="w-16 h-16 rounded-2xl bg-slate-800 border border-indigo-500/40 overflow-hidden flex items-center justify-center text-2xl font-bold text-indigo-400">
                    {inspectedAchievement.trophy?.imageUrl ? (
                      <img
                        src={inspectedAchievement.trophy.imageUrl}
                        alt={inspectedAchievement.name}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      "★"
                    )}
                  </div>
                  <div>
                    <h4 className="text-lg font-bold text-white">
                      {inspectedAchievement.name}
                    </h4>
                    <p className="text-xs font-mono text-indigo-400 break-all">
                      {inspectedAchievement.id}
                    </p>
                  </div>
                </div>
                {inspectedAchievement.description && (
                  <p className="mt-4 text-xs text-slate-300 bg-black/30 p-3 rounded-xl border border-white/5">
                    {inspectedAchievement.description}
                  </p>
                )}
              </div>

              {/* Metadata Breakdown */}
              <div className="space-y-3 text-xs">
                <div className="flex justify-between py-2 border-b border-slate-800/80">
                  <span className="text-slate-400">Condition</span>
                  <span className="text-emerald-300 font-mono text-right max-w-[220px]">
                    {inspectedAchievement.condition || "None"}
                  </span>
                </div>

                <div className="flex justify-between py-2 border-b border-slate-800/80">
                  <span className="text-slate-400">Title ID</span>
                  <span className="text-slate-200 font-mono">
                    {inspectedAchievement.titleId || "None"}
                  </span>
                </div>

                {inspectedAchievement.title && (
                  <div className="p-3 rounded-xl bg-amber-500/5 border border-amber-500/20 space-y-1">
                    <div className="text-amber-300 font-semibold">
                      ★ Linked Title: {inspectedAchievement.title.name}
                    </div>
                    <div className="text-slate-400">
                      {inspectedAchievement.title.description ||
                        "No title description"}
                    </div>
                  </div>
                )}

                <div className="flex justify-between py-2 border-b border-slate-800/80">
                  <span className="text-slate-400">Trophy ID</span>
                  <span className="text-slate-200 font-mono">
                    {inspectedAchievement.trophyId || "None"}
                  </span>
                </div>

                {inspectedAchievement.trophy && (
                  <div className="p-3 rounded-xl bg-purple-500/5 border border-purple-500/20 space-y-1">
                    <div className="text-purple-300 font-semibold">
                      🏆 Linked Trophy: {inspectedAchievement.trophy.name}
                    </div>
                    <div className="text-slate-400">
                      {inspectedAchievement.trophy.description ||
                        "No trophy description"}
                    </div>
                  </div>
                )}

                <div className="flex justify-between py-2 border-b border-slate-800/80">
                  <span className="text-slate-400">Created At</span>
                  <span className="text-slate-200">
                    {new Date(inspectedAchievement.createdAt).toLocaleString()}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-3 pt-4">
              <button
                onClick={() => {
                  const target = inspectedAchievement;
                  setInspectedAchievement(null);
                  openEditModal(target);
                }}
                className="flex-1 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-sm font-semibold text-white transition"
              >
                Edit Achievement
              </button>
              <button
                onClick={() => setInspectedAchievement(null)}
                className="flex-1 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-sm font-medium text-slate-200 transition"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ==========================================
          DRAWER 2: Inspected User Achievements
          (GET /api/achievements?userId=... & /api/achievements/totalUserCount)
          ========================================== */}
      {inspectedUserId && (
        <div className="fixed inset-0 z-50 flex items-center justify-end bg-black/60 backdrop-blur-sm">
          <div className="bg-slate-900 border-l border-slate-800 h-full max-w-lg w-full p-6 overflow-y-auto flex flex-col justify-between">
            <div className="space-y-6">
              <div className="flex items-center justify-between border-b border-slate-800 pb-4">
                <div>
                  <h3 className="text-lg font-bold text-white">
                    User Unlocked Achievements
                  </h3>
                  <p className="text-xs text-indigo-400 font-mono break-all">
                    User ID: {inspectedUserId}
                  </p>
                </div>
                <button
                  onClick={() => setInspectedUserId(null)}
                  className="text-slate-400 hover:text-white text-sm"
                >
                  ✕
                </button>
              </div>

              <div className="flex items-center justify-between bg-slate-950 border border-slate-800 rounded-xl p-4">
                <div>
                  <span className="text-xs text-slate-400 uppercase">
                    Total Unlocked
                  </span>
                  <div className="text-2xl font-extrabold text-white">
                    {userAchievementTotalCount}
                  </div>
                </div>
                {canGiveRevokeOrDelete && (
                  <button
                    onClick={() => {
                      setGrantMode("give");
                      setGrantTargetType("userId");
                      setGrantUserId(inspectedUserId);
                      setIsGiveRevokeModalOpen(true);
                    }}
                    className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-xs font-semibold text-white transition"
                  >
                    + Grant Achievement
                  </button>
                )}
              </div>

              {userAchievements.length === 0 ? (
                <div className="py-12 text-center text-sm text-slate-400">
                  This user has not unlocked any achievements yet.
                </div>
              ) : (
                <div className="space-y-3">
                  {userAchievements.map((ua) => (
                    <div
                      key={ua.achievementId}
                      className="p-4 rounded-xl bg-slate-950 border border-slate-800 flex items-start justify-between gap-4"
                    >
                      <div className="space-y-1">
                        <div className="font-semibold text-white text-sm">
                          {ua.achievement?.name || "Unnamed Achievement"}
                        </div>
                        <div className="text-xs text-slate-400">
                          {ua.achievement?.description}
                        </div>
                        <div className="text-[11px] font-mono text-indigo-400">
                          ID: {ua.achievementId}
                        </div>
                        <div className="text-[11px] text-slate-500">
                          Unlocked:{" "}
                          {new Date(ua.unlockedAt).toLocaleString()}
                        </div>
                      </div>
                      {canGiveRevokeOrDelete && (
                        <button
                          onClick={() =>
                            handleQuickRevokeFromUser(
                              ua.userId,
                              ua.achievementId
                            )
                          }
                          className="px-2.5 py-1 rounded-lg text-xs font-medium bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/20 transition flex-shrink-0"
                        >
                          Revoke
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            <button
              onClick={() => setInspectedUserId(null)}
              className="w-full mt-6 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-sm font-medium text-slate-200 transition"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
