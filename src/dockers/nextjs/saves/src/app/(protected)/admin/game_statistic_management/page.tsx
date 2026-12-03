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

export interface UserRankIndexDto {
  rankIndex: number;
  totalUserCount: number;
}

export interface GetUserTotalCountDto {
  totalUserCount: number;
}

export type GameType = "CASUAL" | "RANKED" | "TOURNAMENT";
export type GameFormat = "BEGINNER" | "PRO" | "TURBO" | "CUSTOM";

export interface TournamentMatchHistoryDto {
  roundNumber: number;
  isFinalRound: boolean;
  status: "PENDING" | "QUALIFIED" | "DISQUALIFIED" | "FINAL";
  playerPlace: number | null;
}

export interface GameMatchNoIdDto {
  gameType: GameType;
  totalHandsPlayed: number;
  gameFormat: GameFormat;
  startingChips: number;
  bigBlind: number;
  ante: number;
  totalPlayer: number;
  createdByUserId: string | null;
  startedAt: string;
  endedAt: string;
}

export interface GetGameMatchDto {
  gameMatchId: string;
  playerPlace: number;
  playCount: number;
  winCount: number;
  rankEarned: number;
  expEarned: number;
  tournament?: TournamentMatchHistoryDto;
  gameMatch: GameMatchNoIdDto;
}

/**
 * Flexible interface for /game/statistics and /game/statistics/find responses.
 * Accommodates standard user/stat properties while preserving any additional
 * dynamic columns returned by the backend.
 */
export interface UserGameStatisticRecord {
  userId?: string;
  id?: string;
  tagId?: string;
  email?: string;
  displayName?: string | null;
  avatarUrl?: string | null;
  rank?: number;
  rankScore?: number;
  elo?: number;
  mmr?: number;
  points?: number;
  level?: number;
  exp?: number;
  totalExp?: number;
  playCount?: number;
  gamesPlayed?: number;
  matchesPlayed?: number;
  totalGames?: number;
  winCount?: number;
  wins?: number;
  gamesWon?: number;
  loseCount?: number;
  losses?: number;
  winRate?: number;
  totalHandsPlayed?: number;
  handsPlayed?: number;
  handsWon?: number;
  biggestPotWon?: number;
  totalChipsWon?: number;
  netChips?: number;
  createdAt?: string;
  updatedAt?: string;
  user?: {
    id?: string;
    tagId?: string;
    email?: string;
    user_profile?: {
      displayName?: string | null;
      avatarUrl?: string | null;
    } | null;
  };
  user_profile?: {
    displayName?: string | null;
    avatarUrl?: string | null;
  } | null;
  [key: string]: unknown;
}

type LookupMode = "userId" | "email" | "tagId";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const SYSADMIN_ALLOWED_ROLES: UserRole[] = ["ADMIN", "DEVELOPER", "EDITOR"];

const ROLE_RATE_LIMITS: Record<
  UserRole,
  { statsListPerMin: number; statsFindPerMin: number }
> = {
  ADMIN: { statsListPerMin: 50, statsFindPerMin: 200 },
  DEVELOPER: { statsListPerMin: 30, statsFindPerMin: 100 },
  EDITOR: { statsListPerMin: 15, statsFindPerMin: 50 },
  USER: { statsListPerMin: 8, statsFindPerMin: 20 },
};

// ==========================================
// Main Component
// ==========================================

export default function SysAdminGameStatisticManagementPage() {
  // Auth & Role State (GET /api/user/profile)
  const [currentUser, setCurrentUser] = useState<GetUserProfileDto | null>(
    null
  );
  const [currentRole, setCurrentRole] = useState<UserRole | null>(null);
  const [authChecking, setAuthChecking] = useState<boolean>(true);
  const [authError, setAuthError] = useState<string | null>(null);

  // Data & Pagination State (GET /api/game/statistics)
  const [statsList, setStatsList] = useState<UserGameStatisticRecord[]>([]);
  const [totalCount, setTotalCount] = useState<number>(0);
  const [limit, setLimit] = useState<number>(20);
  const [offset, setOffset] = useState<number>(0);
  const [orderByRank, setOrderByRank] = useState<boolean>(true);
  const [loading, setLoading] = useState<boolean>(false);

  // Broken Avatar Image Tracker (prevents console image warnings)
  const [failedAvatars, setFailedAvatars] = useState<Record<string, boolean>>(
    {}
  );

  // Find User Stats State (GET /api/game/statistics/find)
  // Exactly ONE query parameter (userId, email, or tagId) must be provided
  const [lookupMode, setLookupMode] = useState<LookupMode>("tagId");
  const [lookupQuery, setLookupQuery] = useState<string>("");
  const [lookupLoading, setLookupLoading] = useState<boolean>(false);

  // Direct Rank Index Calculator State (GET /api/game/statistics/findRankIndex)
  const [rankLookupUserId, setRankLookupUserId] = useState<string>("");
  const [rankLookupResult, setRankLookupResult] = useState<{
    userId: string;
    data: UserRankIndexDto;
  } | null>(null);
  const [rankLookupLoading, setRankLookupLoading] = useState<boolean>(false);

  // Inspected User Drawer State
  const [inspectedStat, setInspectedStat] =
    useState<UserGameStatisticRecord | null>(null);
  const [inspectedRankIndex, setInspectedRankIndex] =
    useState<UserRankIndexDto | null>(null);
  const [inspectedMatches, setInspectedMatches] = useState<GetGameMatchDto[]>(
    []
  );
  const [drawerLoading, setDrawerLoading] = useState<boolean>(false);

  // Notification Toast State
  const [toast, setToast] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  const showToast = useCallback((type: "success" | "error", message: string) => {
    setToast({ type, message });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(timer);
  }, [toast]);

  const getHeaders = useCallback((): Record<string, string> => {
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
    };
    if (typeof window !== "undefined") {
      const token =
        window.localStorage.getItem("accessToken") ||
        window.localStorage.getItem("token");
      if (token) {
        headers["Authorization"] = `Bearer ${token}`;
      }
    }
    return headers;
  }, []);

  // ==========================================
  // Role Permission Helpers
  // ==========================================

  // EDITOR, DEVELOPER, ADMIN can access the SysAdmin page and /user/dev/totalCount
  const canAccessSysAdmin =
    currentRole !== null && SYSADMIN_ALLOWED_ROLES.includes(currentRole);

  // DEVELOPER and ADMIN have elevated inspection capabilities (UUID & raw JSON inspection)
  const isDevOrAdmin =
    currentRole === "ADMIN" || currentRole === "DEVELOPER";

  // ADMIN has full unrestricted access
  const isAdmin = currentRole === "ADMIN";

  // ==========================================
  // Pre-Flight Profile & Role Verification
  // ==========================================

  useEffect(() => {
    let isMounted = true;

    const verifyRole = async () => {
      setAuthChecking(true);
      setAuthError(null);

      try {
        const res = await fetch("/api/user/profile", {
          method: "GET",
          headers: getHeaders(),
        });

        if (!res.ok) {
          if (isMounted) {
            setAuthError(
              res.status === 401
                ? "Authentication required. Please log in to access SysAdmin Game Statistics."
                : `Unable to verify user session (HTTP ${res.status}).`
            );
          }
          return;
        }

        const profileData: GetUserProfileDto = await res.json();
        if (isMounted) {
          setCurrentUser(profileData);
          setCurrentRole(profileData.role ?? "USER");

          // If EDITOR role, ensure lookupMode isn't stuck on UUID if hidden
          if (profileData.role === "EDITOR") {
            setLookupMode("tagId");
          }
        }
      } catch {
        if (isMounted) {
          setAuthError("Unable to reach profile verification service.");
        }
      } finally {
        if (isMounted) {
          setAuthChecking(false);
        }
      }
    };

    verifyRole();
    return () => {
      isMounted = false;
    };
  }, [getHeaders]);

  // ==========================================
  // Data Normalization Helpers
  // ==========================================

  const extractUserId = (item: UserGameStatisticRecord): string => {
    return item.userId || item.id || item.user?.id || "";
  };

  const extractTagId = (item: UserGameStatisticRecord): string => {
    return item.tagId || item.user?.tagId || "";
  };

  const extractEmail = (item: UserGameStatisticRecord): string => {
    return item.email || item.user?.email || "";
  };

  const extractDisplayName = (item: UserGameStatisticRecord): string | null => {
    return (
      item.displayName ||
      item.user_profile?.displayName ||
      item.user?.user_profile?.displayName ||
      null
    );
  };

  const extractAvatarUrl = (item: UserGameStatisticRecord): string | null => {
    return (
      item.avatarUrl ||
      item.user_profile?.avatarUrl ||
      item.user?.user_profile?.avatarUrl ||
      null
    );
  };

  const extractRankValue = (item: UserGameStatisticRecord): number | null => {
    const val =
      item.rank ?? item.rankScore ?? item.elo ?? item.mmr ?? item.points;
    return typeof val === "number" ? val : null;
  };

  const extractPlayCount = (item: UserGameStatisticRecord): number => {
    return (
      item.playCount ??
      item.gamesPlayed ??
      item.matchesPlayed ??
      item.totalGames ??
      item.totalHandsPlayed ??
      0
    );
  };

  const extractWinCount = (item: UserGameStatisticRecord): number => {
    return item.winCount ?? item.wins ?? item.gamesWon ?? item.handsWon ?? 0;
  };

  const extractExpValue = (item: UserGameStatisticRecord): number | null => {
    const rawExp =
      item.exp ??
      item.totalExp ??
      (typeof item.experience === "number" ? item.experience : undefined);
    return typeof rawExp === "number" ? rawExp : null;
  };

  // ==========================================
  // API Handlers
  // ==========================================

  // 1. Fetch All User Statistics (GET /api/game/statistics) & Total User Count (/api/user/dev/totalCount)
  const fetchStatsAndCount = useCallback(async () => {
    // Guard: Do not call SysAdmin APIs until role is verified as ADMIN, DEVELOPER, or EDITOR
    if (!canAccessSysAdmin) return;

    setLoading(true);
    try {
      const safeLimit = Math.min(1000, Math.max(0, limit));
      const safeOffset = Math.max(0, offset);

      const queryParams = new URLSearchParams({
        limit: String(safeLimit),
        offset: String(safeOffset),
        orderByRank: String(orderByRank),
      });

      // /api/user/dev/totalCount is strictly for ADMIN, DEVELOPER, and EDITOR
      const [statsRes, countRes] = await Promise.all([
        fetch(`/api/game/statistics?${queryParams.toString()}`, {
          method: "GET",
          headers: getHeaders(),
        }),
        fetch("/api/user/dev/totalCount", {
          method: "GET",
          headers: getHeaders(),
        }),
      ]);

      if (statsRes.status === 400) {
        showToast(
          "error",
          "Bad Request (400): Invalid limit (0-1000), offset (>= 0), or orderByRank boolean."
        );
        return;
      }

      if (statsRes.status === 401) {
        showToast("error", "Unauthorized (401): Missing or invalid JWT token.");
        return;
      }

      if (statsRes.status === 429) {
        showToast(
          "error",
          `Rate limit exceeded for ${currentRole} role. Please wait before refreshing.`
        );
        return;
      }

      if (!statsRes.ok) {
        showToast(
          "error",
          `Failed to fetch game statistics (HTTP ${statsRes.status})`
        );
        return;
      }

      const rawData = await statsRes.json();

      const normalizedList: UserGameStatisticRecord[] = Array.isArray(rawData)
        ? rawData
        : Array.isArray(rawData?.data)
        ? rawData.data
        : Array.isArray(rawData?.items)
        ? rawData.items
        : Array.isArray(rawData?.statistics)
        ? rawData.statistics
        : [];

      setStatsList(normalizedList);

      if (countRes.ok) {
        const countData: GetUserTotalCountDto = await countRes.json();
        setTotalCount(countData.totalUserCount);
      } else if (typeof rawData?.totalCount === "number") {
        setTotalCount(rawData.totalCount);
      }
    } catch {
      showToast("error", "Error connecting to game statistics service.");
    } finally {
      setLoading(false);
    }
  }, [canAccessSysAdmin, limit, offset, orderByRank, getHeaders, currentRole, showToast]);

  useEffect(() => {
    if (!authChecking && canAccessSysAdmin) {
      fetchStatsAndCount();
    }
  }, [authChecking, canAccessSysAdmin, fetchStatsAndCount]);

  // Helper: Fetch Rank Index & Recent Matches for Drawer Inspection
  const loadAdditionalInspectionData = async (targetUserId: string) => {
    if (!targetUserId || !UUID_REGEX.test(targetUserId) || !canAccessSysAdmin) {
      return;
    }

    setDrawerLoading(true);
    setInspectedRankIndex(null);
    setInspectedMatches([]);

    try {
      const params = new URLSearchParams({ userId: targetUserId });

      // Only DEVELOPER and ADMIN automatically fetch full match history on drawer open
      const requests: Promise<Response>[] = [
        fetch(`/api/game/statistics/findRankIndex?${params.toString()}`, {
          method: "GET",
          headers: getHeaders(),
        }),
      ];

      if (isDevOrAdmin) {
        requests.push(
          fetch(
            `/api/game/matches?userId=${encodeURIComponent(
              targetUserId
            )}&limit=5&offset=0`,
            {
              method: "GET",
              headers: getHeaders(),
            }
          )
        );
      }

      const [rankRes, matchesRes] = await Promise.all(requests);

      if (rankRes && rankRes.ok) {
        const rankData: UserRankIndexDto = await rankRes.json();
        setInspectedRankIndex(rankData);
      }

      if (matchesRes && matchesRes.ok) {
        const matchesData: GetGameMatchDto[] = await matchesRes.json();
        if (Array.isArray(matchesData)) {
          setInspectedMatches(matchesData);
        }
      }
    } catch {
      // Silent fallback so no console errors or warnings appear
    } finally {
      setDrawerLoading(false);
    }
  };

  // 2. Find User Statistics by ID, Email, or Tag ID (GET /api/game/statistics/find)
  const handleFindUserStats = async (
    e?: React.FormEvent,
    overrideMode?: LookupMode,
    overrideValue?: string
  ) => {
    if (e) e.preventDefault();
    if (!canAccessSysAdmin) return;

    const mode = overrideMode || lookupMode;
    const query = (overrideValue ?? lookupQuery).trim();

    if (!query) {
      showToast("error", `Please enter a valid ${mode} to search.`);
      return;
    }

    // Validate UUID format when searching by userId to prevent HTTP 400
    if (mode === "userId" && !UUID_REGEX.test(query)) {
      showToast(
        "error",
        "Invalid UUID format for userId (expected standard 36-char UUID)."
      );
      return;
    }

    setLookupLoading(true);
    try {
      // Strictly send ONLY 1 query parameter (userId, email, OR tagId)
      const param = new URLSearchParams({ [mode]: query });

      const res = await fetch(
        `/api/game/statistics/find?${param.toString()}`,
        {
          method: "GET",
          headers: getHeaders(),
        }
      );

      if (res.status === 400) {
        showToast(
          "error",
          "Bad Request (400): Must provide 1 query param only, or invalid UUID format for userId."
        );
        return;
      }

      if (res.status === 401) {
        showToast("error", "Unauthorized (401): Missing or invalid JWT token.");
        return;
      }

      if (res.status === 404) {
        showToast("error", "Not Found (404): No statistics found for this user.");
        return;
      }

      if (res.status === 429) {
        showToast(
          "error",
          `Rate limit reached for ${currentRole} role. Please wait a moment.`
        );
        return;
      }

      if (!res.ok) {
        showToast("error", `Statistics lookup failed (HTTP ${res.status})`);
        return;
      }

      const statData: UserGameStatisticRecord = await res.json();
      setInspectedStat(statData);

      const resolvedUserId =
        extractUserId(statData) || (mode === "userId" ? query : "");
      if (resolvedUserId && UUID_REGEX.test(resolvedUserId)) {
        await loadAdditionalInspectionData(resolvedUserId);
      }
    } catch {
      showToast("error", "Failed to find user statistics.");
    } finally {
      setLookupLoading(false);
    }
  };

  // 3. Find User Rank Index (GET /api/game/statistics/findRankIndex?userId=...)
  const handleFindRankIndex = async (
    e?: React.FormEvent,
    customUserId?: string
  ) => {
    if (e) e.preventDefault();
    if (!canAccessSysAdmin) return;

    const targetId = (customUserId ?? rankLookupUserId).trim();

    // Guard against malformed UUID before calling API
    if (targetId && !UUID_REGEX.test(targetId)) {
      showToast(
        "error",
        "Invalid UUID format for userId (expected standard 36-char UUID)."
      );
      return;
    }

    setRankLookupLoading(true);
    try {
      const queryString = targetId
        ? `?${new URLSearchParams({ userId: targetId }).toString()}`
        : "";

      const res = await fetch(
        `/api/game/statistics/findRankIndex${queryString}`,
        {
          method: "GET",
          headers: getHeaders(),
        }
      );

      if (res.status === 401) {
        showToast("error", "Unauthorized (401): Missing or invalid JWT token.");
        return;
      }

      if (!res.ok) {
        showToast("error", `Rank index lookup failed (HTTP ${res.status})`);
        return;
      }

      const data: UserRankIndexDto = await res.json();
      setRankLookupResult({
        userId:
          targetId ||
          currentUser?.user_profile?.displayName ||
          currentUser?.tagId ||
          "Current Authenticated User",
        data,
      });
      showToast("success", `Rank index retrieved (#${data.rankIndex}).`);
    } catch {
      showToast("error", "Failed to fetch user rank index.");
    } finally {
      setRankLookupLoading(false);
    }
  };

  // Inspect directly from a table row
  const handleInspectRow = async (row: UserGameStatisticRecord) => {
    setInspectedStat(row);
    const uid = extractUserId(row);
    const tag = extractTagId(row);
    const email = extractEmail(row);

    // Fetch freshest single record if identifier is available
    if (uid && UUID_REGEX.test(uid) && isDevOrAdmin) {
      await handleFindUserStats(undefined, "userId", uid);
    } else if (tag) {
      await handleFindUserStats(undefined, "tagId", tag);
    } else if (email) {
      await handleFindUserStats(undefined, "email", email);
    } else if (uid && UUID_REGEX.test(uid)) {
      await loadAdditionalInspectionData(uid);
    }
  };

  // ==========================================
  // UI Helpers & Derived Metrics
  // ==========================================

  const calculateWinRate = (wins: number, total: number): string => {
    if (!total || total <= 0) return "0.0%";
    return `${Math.min(100, Math.max(0, (wins / total) * 100)).toFixed(1)}%`;
  };

  const calculatePercentile = (rankIndex: number, total: number): string => {
    if (!total || total <= 0 || rankIndex <= 0) return "N/A";
    const pct = ((total - rankIndex + 1) / total) * 100;
    return `Top ${(100 - pct + (1 / total) * 100).toFixed(1)}%`;
  };

  const getPositionBadgeStyle = (position: number) => {
    if (position === 1)
      return "bg-amber-500/20 text-amber-300 border-amber-500/40";
    if (position === 2)
      return "bg-slate-300/15 text-slate-200 border-slate-400/40";
    if (position === 3)
      return "bg-orange-500/20 text-orange-300 border-orange-500/40";
    return "bg-slate-800/80 text-slate-400 border-slate-700";
  };

  const getRoleBadgeStyle = (role: UserRole | null) => {
    switch (role) {
      case "ADMIN":
        return "bg-rose-500/15 text-rose-300 border-rose-500/30";
      case "DEVELOPER":
        return "bg-indigo-500/15 text-indigo-300 border-indigo-500/30";
      case "EDITOR":
        return "bg-emerald-500/15 text-emerald-300 border-emerald-500/30";
      default:
        return "bg-slate-800 text-slate-400 border-slate-700";
    }
  };

  const currentPage = Math.floor(offset / Math.max(1, limit)) + 1;
  const totalPages = Math.max(1, Math.ceil(totalCount / Math.max(1, limit)));

  // Role-adjusted pagination options to respect OpenAPI per-role rate limits & payload constraints
  const allowedLimits = isAdmin
    ? [10, 20, 50, 100, 250]
    : currentRole === "DEVELOPER"
    ? [10, 20, 50, 100]
    : [10, 20, 50];

  // Extra primitive properties for dynamic columns
  const getExtraScalarEntries = (record: UserGameStatisticRecord) => {
    const hiddenKeys = new Set([
      "userId",
      "id",
      "tagId",
      "email",
      "displayName",
      "avatarUrl",
      "user",
      "user_profile",
    ]);
    return Object.entries(record).filter(
      ([key, val]) =>
        !hiddenKeys.has(key) &&
        (typeof val === "string" ||
          typeof val === "number" ||
          typeof val === "boolean")
    );
  };

  // ==========================================
  // Pre-Flight Auth & Role Gate Screens
  // ==========================================

  if (authChecking) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-6">
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-8 max-w-md w-full text-center space-y-3">
          <div className="w-8 h-8 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin mx-auto" />
          <h2 className="text-base font-semibold text-white">
            Verifying SysAdmin Permissions...
          </h2>
          <p className="text-xs text-slate-400">
            Checking role credentials via <code className="text-indigo-400">/api/user/profile</code>
          </p>
        </div>
      </div>
    );
  }

  if (authError || !canAccessSysAdmin) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-6">
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-8 max-w-md w-full text-center space-y-4">
          <div className="w-12 h-12 rounded-full bg-rose-500/10 border border-rose-500/30 text-rose-400 flex items-center justify-center mx-auto text-lg font-bold">
            !
          </div>
          <h2 className="text-lg font-bold text-white">Access Restricted</h2>
          <p className="text-xs text-slate-400 leading-relaxed">
            {authError ||
              "Your account role does not have permission to view the SysAdmin Game Statistic Management console. Required role: EDITOR, DEVELOPER, or ADMIN."}
          </p>
          {currentRole && (
            <div className="pt-2">
              <span className="text-xs text-slate-500">Detected Role: </span>
              <span
                className={`text-xs font-semibold px-2.5 py-0.5 rounded-md border ${getRoleBadgeStyle(
                  currentRole
                )}`}
              >
                {currentRole}
              </span>
            </div>
          )}
        </div>
      </div>
    );
  }

  const rateLimitInfo = ROLE_RATE_LIMITS[currentRole || "EDITOR"];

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
            type="button"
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
          <div>
            <div className="flex items-center gap-2.5">
              <h1 className="text-xl font-bold tracking-tight text-white">
                SysAdmin Game Statistic Management
              </h1>
              <span
                className={`text-[11px] font-bold px-2.5 py-0.5 rounded-md border ${getRoleBadgeStyle(
                  currentRole
                )}`}
              >
                {currentRole}
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              Monitor global player rankings, match performance metrics, and rank percentiles • Rate Quota:{" "}
              <span className="text-slate-300 font-medium">
                {rateLimitInfo.statsListPerMin}/min list, {rateLimitInfo.statsFindPerMin}/min lookup
              </span>
            </p>
          </div>

          <div className="flex items-center gap-3">
            {/* Toggle Order By Rank */}
            <button
              type="button"
              onClick={() => {
                setOrderByRank((prev) => !prev);
                setOffset(0);
              }}
              className={`px-3.5 py-2 rounded-lg text-xs font-semibold border transition flex items-center gap-2 ${
                orderByRank
                  ? "bg-indigo-600/20 text-indigo-300 border-indigo-500/40"
                  : "bg-slate-800 text-slate-300 border-slate-700 hover:bg-slate-700"
              }`}
            >
              <span>{orderByRank ? "★" : "☆"}</span>
              Order by Rank: {orderByRank ? "ON" : "OFF"}
            </button>

            <button
              type="button"
              onClick={fetchStatsAndCount}
              disabled={loading}
              className="px-4 py-2 rounded-lg text-sm font-semibold bg-indigo-600 hover:bg-indigo-500 text-white shadow-lg shadow-indigo-600/20 transition flex items-center gap-2 disabled:opacity-50"
            >
              <span>↻</span> Refresh Stats
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        {/* Top Row: Metrics + Exact Statistics Lookup */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Metric Cards */}
          <div className="lg:col-span-5 grid grid-cols-2 gap-4">
            <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-5 flex flex-col justify-between">
              <span className="text-xs font-medium text-slate-400 uppercase tracking-wider">
                Total Registered Users
              </span>
              <div className="mt-2 flex items-baseline justify-between">
                <span className="text-3xl font-extrabold text-white">
                  {totalCount}
                </span>
                <span className="text-xs text-slate-500 font-mono">
                  /user/dev/totalCount
                </span>
              </div>
            </div>

            <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-5 flex flex-col justify-between">
              <span className="text-xs font-medium text-slate-400 uppercase tracking-wider">
                Loaded Records
              </span>
              <div className="mt-2 flex items-baseline justify-between">
                <span className="text-3xl font-extrabold text-indigo-400">
                  {statsList.length}
                </span>
                <span className="text-xs text-slate-400">
                  {orderByRank ? "Ranked Order" : "Default Order"}
                </span>
              </div>
            </div>
          </div>

          {/* Exact Statistics Lookup Bar (GET /api/game/statistics/find) */}
          <div className="lg:col-span-7 bg-slate-900/70 border border-slate-800 rounded-2xl p-5">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-medium text-slate-400 uppercase tracking-wider">
                Find User Statistics (GET /api/game/statistics/find)
              </span>
              <span className="text-[11px] text-slate-500">
                1 param only ({isDevOrAdmin ? "userId | email | tagId" : "email | tagId"})
              </span>
            </div>
            <form
              onSubmit={handleFindUserStats}
              className="flex flex-col sm:flex-row gap-2"
            >
              <select
                value={lookupMode}
                onChange={(e) => setLookupMode(e.target.value as LookupMode)}
                className="px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-sm text-slate-200 focus:outline-none focus:border-indigo-500"
              >
                <option value="tagId">By Tag ID (?tagId=)</option>
                <option value="email">By Email (?email=)</option>
                {isDevOrAdmin && (
                  <option value="userId">By User UUID (?userId=)</option>
                )}
              </select>
              <input
                type="text"
                value={lookupQuery}
                onChange={(e) => setLookupQuery(e.target.value)}
                placeholder={
                  lookupMode === "tagId"
                    ? "Enter tagId (e.g. YYMMDD_0000)"
                    : lookupMode === "email"
                    ? "Enter email (e.g. user@example.com)"
                    : "Enter UUID (e.g. 01a105d0-bf8f-758a-a1ab-cf9098fded20)"
                }
                className="flex-1 px-3.5 py-2 bg-slate-950 border border-slate-800 rounded-xl text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-indigo-500"
              />
              <button
                type="submit"
                disabled={lookupLoading}
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-medium rounded-xl transition disabled:opacity-50"
              >
                {lookupLoading ? "Searching..." : "Find Stats"}
              </button>
            </form>
          </div>
        </div>

        {/* Second Row: Rank Index & Percentile Checker (GET /api/game/statistics/findRankIndex) */}
        <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-5">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="text-xs font-medium text-slate-400 uppercase tracking-wider">
                  Rank Index & Percentile Lookup
                </span>
                <code className="text-[11px] text-indigo-400 bg-slate-950 px-2 py-0.5 rounded border border-slate-800">
                  GET /api/game/statistics/findRankIndex
                </code>
              </div>
              <p className="text-xs text-slate-400">
                {isDevOrAdmin ? (
                  <>
                    Provide a <code className="text-slate-300">userId</code> (or leave blank for your own account) to retrieve{" "}
                    <code className="text-slate-300">rankIndex</code> and{" "}
                    <code className="text-slate-300">totalUserCount</code>.
                  </>
                ) : (
                  <>
                    Retrieve your own account&apos;s global{" "}
                    <code className="text-slate-300">rankIndex</code> and{" "}
                    <code className="text-slate-300">totalUserCount</code>.
                  </>
                )}
              </p>
            </div>

            <form
              onSubmit={handleFindRankIndex}
              className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 flex-1 max-w-xl justify-end"
            >
              {isDevOrAdmin && (
                <input
                  type="text"
                  value={rankLookupUserId}
                  onChange={(e) => setRankLookupUserId(e.target.value)}
                  placeholder="Optional userId (e.g. 01a105d0-bf8f-758a-a1ab-cf9098fded20)"
                  className="flex-1 px-3.5 py-2 bg-slate-950 border border-slate-800 rounded-xl text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-indigo-500"
                />
              )}
              <button
                type="submit"
                disabled={rankLookupLoading}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-100 text-sm font-medium rounded-xl border border-slate-700 transition disabled:opacity-50 whitespace-nowrap"
              >
                {rankLookupLoading
                  ? "Checking..."
                  : isDevOrAdmin
                  ? "Check Rank Index"
                  : "Check My Rank Index"}
              </button>
            </form>
          </div>

          {/* Rank Index Result Banner */}
          {rankLookupResult && (
            <div className="mt-4 pt-4 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-4 bg-slate-950/60 px-4 py-3 rounded-xl border border-slate-800">
              <div className="flex items-center gap-3">
                <span className="px-2.5 py-1 rounded-lg bg-amber-500/10 border border-amber-500/30 text-amber-300 font-bold text-sm">
                  Rank #{rankLookupResult.data.rankIndex}
                </span>
                <div>
                  <div className="text-xs text-slate-300 font-medium">
                    Target:{" "}
                    <span className="font-mono text-indigo-300">
                      {rankLookupResult.userId}
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-400">
                    Out of{" "}
                    <span className="text-white font-semibold">
                      {rankLookupResult.data.totalUserCount}
                    </span>{" "}
                    total ranked users (
                    <span className="text-emerald-400 font-medium">
                      {calculatePercentile(
                        rankLookupResult.data.rankIndex,
                        rankLookupResult.data.totalUserCount
                      )}
                    </span>
                    )
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setRankLookupResult(null)}
                className="text-xs text-slate-400 hover:text-slate-200"
              >
                Clear
              </button>
            </div>
          )}
        </div>

        {/* Main Statistics Table Card (GET /api/game/statistics) */}
        <div className="bg-slate-900/70 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
          <div className="px-6 py-4 border-b border-slate-800 flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-semibold text-white">
                User Game Statistics Leaderboard
              </h2>
              <p className="text-xs text-slate-400">
                <code className="text-indigo-400">
                  GET /api/game/statistics?limit={limit}&offset={offset}
                  &orderByRank={String(orderByRank)}
                </code>
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <label className="text-xs text-slate-400">Limit:</label>
              <select
                value={limit}
                onChange={(e) => {
                  setLimit(Number(e.target.value));
                  setOffset(0);
                }}
                className="bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1 text-xs text-slate-200"
              >
                {allowedLimits.map((val) => (
                  <option key={val} value={val}>
                    {val}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={fetchStatsAndCount}
                disabled={loading}
                className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs border border-slate-700 disabled:opacity-50"
              >
                ↻ Refresh
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-800/80 text-[11px] font-semibold uppercase tracking-wider text-slate-400 bg-slate-950/40">
                  <th className="py-3.5 px-6"># Pos</th>
                  <th className="py-3.5 px-4">Player / Identifiers</th>
                  <th className="py-3.5 px-4">Rank / Rating</th>
                  <th className="py-3.5 px-4">Matches / Hands</th>
                  <th className="py-3.5 px-4">Win Rate</th>
                  <th className="py-3.5 px-4">EXP & Additional Stats</th>
                  <th className="py-3.5 px-6 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 text-sm">
                {loading ? (
                  <tr>
                    <td colSpan={7} className="py-12 text-center text-slate-400">
                      Fetching user statistics from /api/game/statistics...
                    </td>
                  </tr>
                ) : statsList.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-12 text-center text-slate-400">
                      No game statistics records returned from API.
                    </td>
                  </tr>
                ) : (
                  statsList.map((item, idx) => {
                    const position = offset + idx + 1;
                    const uid = extractUserId(item);
                    const tagId = extractTagId(item);
                    const email = extractEmail(item);
                    const displayName = extractDisplayName(item);
                    const avatarUrl = extractAvatarUrl(item);
                    const rankVal = extractRankValue(item);
                    const plays = extractPlayCount(item);
                    const wins = extractWinCount(item);
                    const expVal = extractExpValue(item);
                    const extraEntries = getExtraScalarEntries(item).slice(0, 3);
                    const rowKey = uid || tagId || String(idx);

                    return (
                      <tr
                        key={rowKey}
                        className="hover:bg-slate-800/30 transition"
                      >
                        {/* Position */}
                        <td className="py-4 px-6 whitespace-nowrap">
                          <span
                            className={`inline-flex items-center justify-center text-xs font-bold px-2.5 py-1 rounded-lg border ${getPositionBadgeStyle(
                              position
                            )}`}
                          >
                            #{position}
                          </span>
                        </td>

                        {/* Player Identity */}
                        <td className="py-4 px-4">
                          <div className="flex items-center gap-3">
                            <div className="w-9 h-9 rounded-full bg-slate-800 border border-slate-700 overflow-hidden flex-shrink-0 flex items-center justify-center text-xs font-bold text-indigo-400">
                              {avatarUrl && !failedAvatars[rowKey] ? (
                                <img
                                  src={avatarUrl}
                                  alt={displayName || tagId || "User"}
                                  className="w-full h-full object-cover"
                                  onError={() =>
                                    setFailedAvatars((prev) => ({
                                      ...prev,
                                      [rowKey]: true,
                                    }))
                                  }
                                />
                              ) : (
                                (displayName || email || tagId || "U")
                                  .charAt(0)
                                  .toUpperCase()
                              )}
                            </div>
                            <div>
                              <div className="font-medium text-white flex items-center gap-2">
                                {displayName || (
                                  <span className="text-slate-400">
                                    {email || "Player"}
                                  </span>
                                )}
                                {tagId && (
                                  <span className="font-mono text-xs text-indigo-400">
                                    #{tagId}
                                  </span>
                                )}
                              </div>
                              {isDevOrAdmin && uid && (
                                <div
                                  className="font-mono text-[11px] text-slate-500 truncate max-w-[200px]"
                                  title={uid}
                                >
                                  {uid}
                                </div>
                              )}
                            </div>
                          </div>
                        </td>

                        {/* Rank / Rating */}
                        <td className="py-4 px-4 whitespace-nowrap">
                          {rankVal !== null ? (
                            <span className="px-2.5 py-1 rounded-lg text-xs font-bold bg-indigo-500/10 text-indigo-300 border border-indigo-500/30">
                              {rankVal.toLocaleString()}
                            </span>
                          ) : (
                            <span className="text-xs text-slate-500 italic">
                              Unranked
                            </span>
                          )}
                        </td>

                        {/* Plays & Wins */}
                        <td className="py-4 px-4 whitespace-nowrap">
                          <div className="text-xs text-slate-200">
                            <span className="font-semibold text-white">
                              {plays.toLocaleString()}
                            </span>{" "}
                            played
                          </div>
                          <div className="text-[11px] text-emerald-400">
                            {wins.toLocaleString()} won
                          </div>
                        </td>

                        {/* Win Rate Progress */}
                        <td className="py-4 px-4 whitespace-nowrap">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-semibold text-slate-200">
                              {item.winRate !== undefined
                                ? `${Number(item.winRate).toFixed(1)}%`
                                : calculateWinRate(wins, plays)}
                            </span>
                          </div>
                          <div className="w-24 h-1.5 bg-slate-800 rounded-full overflow-hidden mt-1">
                            <div
                              className="h-full bg-emerald-500 rounded-full"
                              style={{
                                width:
                                  plays > 0
                                    ? `${Math.min(100, (wins / plays) * 100)}%`
                                    : "0%",
                              }}
                            />
                          </div>
                        </td>

                        {/* EXP & Dynamic Extra Attributes */}
                        <td className="py-4 px-4">
                          <div className="flex flex-wrap gap-1.5">
                            {expVal !== null && (
                              <span className="text-[11px] px-2 py-0.5 rounded bg-amber-500/10 text-amber-300 border border-amber-500/20">
                                EXP: {expVal.toLocaleString()}
                              </span>
                            )}
                            {extraEntries.map(([k, v]) => (
                              <span
                                key={k}
                                className="text-[11px] px-2 py-0.5 rounded bg-slate-800 text-slate-300 border border-slate-700"
                              >
                                {k}: {String(v)}
                              </span>
                            ))}
                          </div>
                        </td>

                        {/* Actions (Role-filtered) */}
                        <td className="py-4 px-6 text-right whitespace-nowrap">
                          <div className="flex items-center justify-end gap-2">
                            {isDevOrAdmin && uid && UUID_REGEX.test(uid) && (
                              <button
                                type="button"
                                onClick={() =>
                                  handleFindRankIndex(undefined, uid)
                                }
                                className="px-2.5 py-1 rounded-lg text-xs font-medium bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 border border-amber-500/20 transition"
                                title="Check Rank Index"
                              >
                                Rank #
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => handleInspectRow(item)}
                              className="px-2.5 py-1 rounded-lg text-xs font-medium bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition"
                            >
                              Inspect
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination Footer */}
          <div className="px-6 py-4 border-t border-slate-800 flex items-center justify-between text-xs text-slate-400">
            <div>
              Offset <span className="text-white font-medium">{offset}</span> •{" "}
              Showing{" "}
              <span className="text-white font-medium">{statsList.length}</span>{" "}
              of <span className="text-white font-medium">{totalCount}</span>{" "}
              total users
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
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
                type="button"
                disabled={
                  statsList.length < limit &&
                  (totalCount > 0 ? offset + limit >= totalCount : true)
                }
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
          DRAWER: Inspected User Statistics & Rank Index
          ========================================== */}
      {inspectedStat && (
        <div className="fixed inset-0 z-50 flex items-center justify-end bg-black/60 backdrop-blur-sm">
          <div className="bg-slate-900 border-l border-slate-800 h-full max-w-lg w-full p-6 overflow-y-auto flex flex-col justify-between">
            <div className="space-y-6">
              {/* Drawer Header */}
              <div className="flex items-center justify-between border-b border-slate-800 pb-4">
                <div>
                  <h3 className="text-lg font-bold text-white">
                    Player Statistics Inspector
                  </h3>
                  <p className="text-xs text-slate-400 font-mono">
                    GET /api/game/statistics/find
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setInspectedStat(null);
                    setInspectedRankIndex(null);
                    setInspectedMatches([]);
                  }}
                  className="text-slate-400 hover:text-white text-sm"
                >
                  ✕
                </button>
              </div>

              {/* Summary Card */}
              <div className="rounded-2xl p-5 bg-slate-950 border border-slate-800 space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="text-base font-bold text-white">
                      {extractDisplayName(inspectedStat) ||
                        extractEmail(inspectedStat) ||
                        "Player Statistics"}
                    </h4>
                    {extractTagId(inspectedStat) && (
                      <p className="text-xs font-mono text-indigo-400">
                        #{extractTagId(inspectedStat)}
                      </p>
                    )}
                    {isDevOrAdmin && extractUserId(inspectedStat) && (
                      <p className="text-[11px] font-mono text-slate-500 mt-0.5">
                        UUID: {extractUserId(inspectedStat)}
                      </p>
                    )}
                  </div>

                  {inspectedRankIndex && (
                    <div className="text-right">
                      <span className="inline-block px-3 py-1 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-300 font-extrabold text-sm">
                        Rank #{inspectedRankIndex.rankIndex}
                      </span>
                      <p className="text-[11px] text-slate-400 mt-1">
                        {calculatePercentile(
                          inspectedRankIndex.rankIndex,
                          inspectedRankIndex.totalUserCount
                        )}{" "}
                        ({inspectedRankIndex.totalUserCount} users)
                      </p>
                    </div>
                  )}
                </div>

                {/* Highlight KPIs */}
                <div className="grid grid-cols-3 gap-3 pt-2">
                  <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-3">
                    <span className="text-[10px] uppercase text-slate-400 block">
                      Played
                    </span>
                    <span className="text-lg font-bold text-white">
                      {extractPlayCount(inspectedStat).toLocaleString()}
                    </span>
                  </div>
                  <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-3">
                    <span className="text-[10px] uppercase text-slate-400 block">
                      Wins
                    </span>
                    <span className="text-lg font-bold text-emerald-400">
                      {extractWinCount(inspectedStat).toLocaleString()}
                    </span>
                  </div>
                  <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-3">
                    <span className="text-[10px] uppercase text-slate-400 block">
                      Win Rate
                    </span>
                    <span className="text-lg font-bold text-indigo-400">
                      {calculateWinRate(
                        extractWinCount(inspectedStat),
                        extractPlayCount(inspectedStat)
                      )}
                    </span>
                  </div>
                </div>
              </div>

              {/* Raw Key-Value Breakdown */}
              <div>
                <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-3">
                  Statistic Fields
                </h4>
                <div className="space-y-2 text-xs bg-slate-950/60 p-4 rounded-xl border border-slate-800">
                  {Object.entries(inspectedStat)
                    .filter(([key]) =>
                      isDevOrAdmin
                        ? true
                        : key !== "userId" && key !== "id" && key !== "user"
                    )
                    .map(([key, value]) => {
                      if (typeof value === "object" && value !== null) {
                        return (
                          <div
                            key={key}
                            className="py-2 border-b border-slate-800/80 last:border-none"
                          >
                            <span className="text-slate-400 font-mono block mb-1">
                              {key}
                            </span>
                            <pre className="text-[11px] text-slate-300 bg-slate-900 p-2 rounded overflow-x-auto">
                              {JSON.stringify(value, null, 2)}
                            </pre>
                          </div>
                        );
                      }

                      return (
                        <div
                          key={key}
                          className="flex justify-between py-1.5 border-b border-slate-800/80 last:border-none gap-4"
                        >
                          <span className="text-slate-400 font-mono">{key}</span>
                          <span className="text-slate-200 font-medium text-right break-all">
                            {value === null || value === undefined
                              ? "null"
                              : String(value)}
                          </span>
                        </div>
                      );
                    })}
                </div>
              </div>

              {/* Recent Matches Preview (GET /api/game/matches) - DEVELOPER & ADMIN */}
              {isDevOrAdmin && (
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                      Recent Match History
                    </h4>
                    <span className="text-[11px] font-mono text-slate-500">
                      GET /api/game/matches
                    </span>
                  </div>

                  {drawerLoading ? (
                    <p className="text-xs text-slate-500 py-4 text-center">
                      Loading rank & recent matches...
                    </p>
                  ) : inspectedMatches.length === 0 ? (
                    <p className="text-xs text-slate-500 py-4 text-center bg-slate-950/40 rounded-xl border border-slate-800">
                      No recent matches found for this user.
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {inspectedMatches.map((m) => (
                        <div
                          key={m.gameMatchId}
                          className="p-3 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between text-xs"
                        >
                          <div>
                            <div className="font-semibold text-white flex items-center gap-2">
                              <span>Place #{m.playerPlace}</span>
                              <span className="text-[10px] px-2 py-0.5 rounded bg-indigo-500/10 text-indigo-300 border border-indigo-500/20">
                                {m.gameMatch?.gameType} •{" "}
                                {m.gameMatch?.gameFormat}
                              </span>
                            </div>
                            <div className="text-[11px] text-slate-400 mt-0.5">
                              Hands: {m.winCount}/{m.playCount} won
                            </div>
                          </div>
                          <div className="text-right">
                            <div
                              className={`font-bold ${
                                m.rankEarned >= 0
                                  ? "text-emerald-400"
                                  : "text-rose-400"
                              }`}
                            >
                              {m.rankEarned >= 0
                                ? `+${m.rankEarned}`
                                : m.rankEarned}{" "}
                              Rank
                            </div>
                            <div className="text-[11px] text-amber-300">
                              +{m.expEarned} EXP
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => {
                setInspectedStat(null);
                setInspectedRankIndex(null);
                setInspectedMatches([]);
              }}
              className="mt-6 w-full py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-sm font-medium text-slate-200 transition"
            >
              Close Inspector
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
