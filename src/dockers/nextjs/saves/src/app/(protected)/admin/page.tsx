"use client";

import React, { useEffect, useState, useCallback } from "react";
import Link from "next/link";

// ==========================================
// OpenAPI Subset Types for Overview Dashboard
// ==========================================

interface GetUserTotalCountDto {
  totalUserCount: number;
}

interface UserAndProfileDto {
  id: string;
  tagId: string;
  email: string;
  role: "ADMIN" | "DEVELOPER" | "EDITOR" | "USER";
  createdAt: string;
  user_profile: {
    displayName: string | null;
    avatarUrl: string | null;
    activeTitleId: string | null;
  } | null;
}

interface TitleDto {
  id: string;
  name: string;
  description: string | null;
  createdAt: string;
}

interface GetLobbyPublicDto {
  details: {
    roomPinId: string;
    roomStatus: "UNAVAILABLE" | "WAITING" | "PLAYING";
    currentPlayerCount: number;
  };
}

interface GetTotalAllAchievementCountDto {
  totalCount: number;
}

interface GetAchievementDto {
  id: string;
  name: string;
  description: string | null;
  condition: string | null;
  titleId: string | null;
  trophyId: string | null;
  createdAt: string;
}

interface GetAllTrophiesCountDto {
  totalCount: number;
}

interface TrophyDto {
  id: string;
  name: string;
  description: string | null;
  imageUrl: string | null;
  createdAt: string;
}

interface GameStatisticItemDto {
  userId?: string;
  id?: string;
  tagId?: string;
  email?: string;
  rank?: number;
  winCount?: number;
  playCount?: number;
  [key: string]: unknown;
}

export default function SysAdminOverviewPage() {
  const [totalUsers, setTotalUsers] = useState<number>(0);
  const [recentUsers, setRecentUsers] = useState<UserAndProfileDto[]>([]);
  const [titles, setTitles] = useState<TitleDto[]>([]);
  const [lobbies, setLobbies] = useState<GetLobbyPublicDto[]>([]);
  const [totalAchievements, setTotalAchievements] = useState<number>(0);
  const [recentAchievements, setRecentAchievements] = useState<GetAchievementDto[]>([]);
  const [totalTrophies, setTotalTrophies] = useState<number>(0);
  const [recentTrophies, setRecentTrophies] = useState<TrophyDto[]>([]);
  const [topStats, setTopStats] = useState<GameStatisticItemDto[]>([]);
  const [backendHello, setBackendHello] = useState<string>("Checking...");
  const [loading, setLoading] = useState<boolean>(true);

  const fetchDashboardSummary = useCallback(async () => {
    setLoading(true);
    try {
      const [
        countRes,
        usersRes,
        titlesRes,
        lobbiesRes,
        achCountRes,
        achListRes,
        trophyCountRes,
        trophyListRes,
        statsRes,
        helloRes,
      ] = await Promise.allSettled([
        fetch("/api/user/dev/totalCount"),
        fetch("/api/user/dev?limit=5&offset=0"),
        fetch("/api/title/all"),
        fetch("/api/game/lobby/allRooms"),
        fetch("/api/achievements/allTotalCount"),
        fetch("/api/achievements/dev/all?limit=5&offset=0"),
        fetch("/api/trophies/allTotalCount"),
        fetch("/api/trophies/dev/all?limit=5&offset=0"),
        fetch("/api/game/statistics?limit=5&offset=0&orderByRank=true"),
        fetch("/api/hello"),
      ]);

      if (countRes.status === "fulfilled" && countRes.value.ok) {
        const data: GetUserTotalCountDto = await countRes.value.json();
        setTotalUsers(data.totalUserCount);
      }

      if (usersRes.status === "fulfilled" && usersRes.value.ok) {
        const data: UserAndProfileDto[] = await usersRes.value.json();
        setRecentUsers(data);
      }

      if (titlesRes.status === "fulfilled" && titlesRes.value.ok) {
        const data: TitleDto[] = await titlesRes.value.json();
        setTitles(data);
      }

      if (lobbiesRes.status === "fulfilled" && lobbiesRes.value.ok) {
        const data: GetLobbyPublicDto[] = await lobbiesRes.value.json();
        setLobbies(data);
      }

      if (achCountRes.status === "fulfilled" && achCountRes.value.ok) {
        const data: GetTotalAllAchievementCountDto = await achCountRes.value.json();
        setTotalAchievements(data.totalCount);
      }

      if (achListRes.status === "fulfilled" && achListRes.value.ok) {
        const data: GetAchievementDto[] = await achListRes.value.json();
        setRecentAchievements(data);
      }

      if (trophyCountRes.status === "fulfilled" && trophyCountRes.value.ok) {
        const data: GetAllTrophiesCountDto = await trophyCountRes.value.json();
        setTotalTrophies(data.totalCount);
      }

      if (trophyListRes.status === "fulfilled" && trophyListRes.value.ok) {
        const data: TrophyDto[] = await trophyListRes.value.json();
        setRecentTrophies(data);
      }

      if (statsRes.status === "fulfilled" && statsRes.value.ok) {
        const data = await statsRes.value.json();
        setTopStats(Array.isArray(data) ? data : []);
      }

      if (helloRes.status === "fulfilled" && helloRes.value.ok) {
        const text = await helloRes.value.text();
        setBackendHello(text.replace(/^"|"$/g, "") || "Online (200 OK)");
      } else {
        setBackendHello("Unreachable");
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDashboardSummary();
  }, [fetchDashboardSummary]);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      {/* Header */}
      <header className="border-b border-slate-800 bg-slate-900/60">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-white">
              System Administration Overview
            </h1>
            <p className="text-xs text-slate-400 mt-1">
              Central portal for managing users, titles, achievements, trophies, game statistics, and system status
            </p>
          </div>

          {/* Quick Service & Action Buttons */}
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/admin/api-docs"
              className="px-3.5 py-2 rounded-xl bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-300 text-xs font-semibold border border-emerald-500/30 transition"
            >
              📖 API Docs
            </Link>
            <Link
              href="/admin/adminer"
              className="px-3.5 py-2 rounded-xl bg-blue-500/10 hover:bg-blue-500/20 text-blue-300 text-xs font-semibold border border-blue-500/30 transition"
            >
              🗄️ Adminer
            </Link>
            <Link
              href="/admin/dozzle"
              className="px-3.5 py-2 rounded-xl bg-orange-500/10 hover:bg-orange-500/20 text-orange-300 text-xs font-semibold border border-orange-500/30 transition"
            >
              📋 Dozzle
            </Link>
            <Link
              href="/admin/redis-insight"
              className="px-3.5 py-2 rounded-xl bg-red-500/10 hover:bg-red-500/20 text-red-300 text-xs font-semibold border border-red-500/30 transition"
            >
              ⚡ RedisInsight
            </Link>
            <button
              onClick={fetchDashboardSummary}
              className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold border border-slate-700 transition"
            >
              ↻ Refresh Metrics
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        {/* Primary Module Navigation Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {/* User Management Card */}
          <Link
            href="/admin/user_management"
            className="group relative bg-gradient-to-br from-slate-900 via-slate-900 to-indigo-950/50 border border-slate-800 hover:border-indigo-500/60 rounded-2xl p-6 transition shadow-xl flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center justify-between">
                <span className="px-3 py-1 rounded-lg text-xs font-semibold bg-indigo-500/10 text-indigo-400 border border-indigo-500/30">
                  User Controller
                </span>
                <span className="text-xs font-mono text-slate-400 group-hover:text-indigo-300 transition">
                  /admin/user_management →
                </span>
              </div>
              <h2 className="text-xl font-bold text-white mt-4 group-hover:text-indigo-300 transition">
                User & Role Management
              </h2>
              <p className="text-sm text-slate-400 mt-2">
                Inspect user profiles by ID or Tag ID, register accounts, switch
                user roles (USER, EDITOR, DEVELOPER, ADMIN), and remove users.
              </p>
            </div>
            <div className="mt-6 pt-4 border-t border-slate-800/80 flex items-center justify-between text-xs">
              <span className="text-slate-400">
                Total Registered:{" "}
                <strong className="text-white">{totalUsers}</strong>
              </span>
              <span className="font-semibold text-indigo-400 group-hover:underline">
                Open User Console
              </span>
            </div>
          </Link>

          {/* Title Management Card */}
          <Link
            href="/admin/title_management"
            className="group relative bg-gradient-to-br from-slate-900 via-slate-900 to-amber-950/40 border border-slate-800 hover:border-amber-500/60 rounded-2xl p-6 transition shadow-xl flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center justify-between">
                <span className="px-3 py-1 rounded-lg text-xs font-semibold bg-amber-500/10 text-amber-300 border border-amber-500/30">
                  Title Controller
                </span>
                <span className="text-xs font-mono text-slate-400 group-hover:text-amber-300 transition">
                  /admin/title_management →
                </span>
              </div>
              <h2 className="text-xl font-bold text-white mt-4 group-hover:text-amber-300 transition">
                Title Catalog & Grants
              </h2>
              <p className="text-sm text-slate-400 mt-2">
                Create and update achievement titles, lookup title metadata, and
                grant or revoke titles for specific users.
              </p>
            </div>
            <div className="mt-6 pt-4 border-t border-slate-800/80 flex items-center justify-between text-xs">
              <span className="text-slate-400">
                Available Titles:{" "}
                <strong className="text-amber-300">{titles.length}</strong>
              </span>
              <span className="font-semibold text-amber-400 group-hover:underline">
                Open Title Console
              </span>
            </div>
          </Link>

          {/* Achievement Management Card */}
          <Link
            href="/admin/achievement_management"
            className="group relative bg-gradient-to-br from-slate-900 via-slate-900 to-purple-950/40 border border-slate-800 hover:border-purple-500/60 rounded-2xl p-6 transition shadow-xl flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center justify-between">
                <span className="px-3 py-1 rounded-lg text-xs font-semibold bg-purple-500/10 text-purple-300 border border-purple-500/30">
                  Achievements Controller
                </span>
                <span className="text-xs font-mono text-slate-400 group-hover:text-purple-300 transition">
                  /admin/achievement_management →
                </span>
              </div>
              <h2 className="text-xl font-bold text-white mt-4 group-hover:text-purple-300 transition">
                Achievement Management
              </h2>
              <p className="text-sm text-slate-400 mt-2">
                Define trigger conditions, link rewards to titles and trophies,
                and grant or revoke achievements for individual players.
              </p>
            </div>
            <div className="mt-6 pt-4 border-t border-slate-800/80 flex items-center justify-between text-xs">
              <span className="text-slate-400">
                Total Achievements:{" "}
                <strong className="text-purple-300">
                  {totalAchievements || recentAchievements.length}
                </strong>
              </span>
              <span className="font-semibold text-purple-400 group-hover:underline">
                Open Achievement Console
              </span>
            </div>
          </Link>

          {/* Trophy Management Card */}
          <Link
            href="/admin/trophy_management"
            className="group relative bg-gradient-to-br from-slate-900 via-slate-900 to-rose-950/40 border border-slate-800 hover:border-rose-500/60 rounded-2xl p-6 transition shadow-xl flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center justify-between">
                <span className="px-3 py-1 rounded-lg text-xs font-semibold bg-rose-500/10 text-rose-300 border border-rose-500/30">
                  Trophies Controller
                </span>
                <span className="text-xs font-mono text-slate-400 group-hover:text-rose-300 transition">
                  /admin/trophy_management →
                </span>
              </div>
              <h2 className="text-xl font-bold text-white mt-4 group-hover:text-rose-300 transition">
                Trophy Catalog & Showcase
              </h2>
              <p className="text-sm text-slate-400 mt-2">
                Create trophies, upload custom trophy artwork, update metadata,
                and award or revoke user trophies.
              </p>
            </div>
            <div className="mt-6 pt-4 border-t border-slate-800/80 flex items-center justify-between text-xs">
              <span className="text-slate-400">
                Available Trophies:{" "}
                <strong className="text-rose-300">
                  {totalTrophies || recentTrophies.length}
                </strong>
              </span>
              <span className="font-semibold text-rose-400 group-hover:underline">
                Open Trophy Console
              </span>
            </div>
          </Link>

          {/* Game Statistic Management Card */}
          <Link
            href="/admin/game_statistic_management"
            className="group relative bg-gradient-to-br from-slate-900 via-slate-900 to-cyan-950/40 border border-slate-800 hover:border-cyan-500/60 rounded-2xl p-6 transition shadow-xl flex flex-col justify-between md:col-span-2 lg:col-span-1"
          >
            <div>
              <div className="flex items-center justify-between">
                <span className="px-3 py-1 rounded-lg text-xs font-semibold bg-cyan-500/10 text-cyan-300 border border-cyan-500/30">
                  Game Statistics Controller
                </span>
                <span className="text-xs font-mono text-slate-400 group-hover:text-cyan-300 transition">
                  /admin/game_statistic_management →
                </span>
              </div>
              <h2 className="text-xl font-bold text-white mt-4 group-hover:text-cyan-300 transition">
                Game Statistics & Leaderboards
              </h2>
              <p className="text-sm text-slate-400 mt-2">
                Browse global ranked leaderboards, inspect player statistics by
                User ID, Email, or Tag ID, and calculate percentile rank indexes.
              </p>
            </div>
            <div className="mt-6 pt-4 border-t border-slate-800/80 flex items-center justify-between text-xs">
              <span className="text-slate-400">
                Ranked Records Loaded:{" "}
                <strong className="text-cyan-300">{topStats.length}</strong>
              </span>
              <span className="font-semibold text-cyan-400 group-hover:underline">
                Open Statistics Console
              </span>
            </div>
          </Link>

          {/* Internal API Documentation Card */}
          <Link
            href="/admin/api-docs"
            className="group relative bg-gradient-to-br from-slate-900 via-slate-900 to-emerald-950/40 border border-slate-800 hover:border-emerald-500/60 rounded-2xl p-6 transition shadow-xl flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center justify-between">
                <span className="px-3 py-1 rounded-lg text-xs font-semibold bg-emerald-500/10 text-emerald-300 border border-emerald-500/30">
                  Developer Portal
                </span>
                <span className="text-xs font-mono text-slate-400 group-hover:text-emerald-300 transition">
                  /admin/api-docs →
                </span>
              </div>
              <h2 className="text-xl font-bold text-white mt-4 group-hover:text-emerald-300 transition">
                Internal API Documentation
              </h2>
              <p className="text-sm text-slate-400 mt-2">
                Explore interactive OpenAPI/Swagger specifications, inspect DTO
                schemas, and test internal backend endpoints directly.
              </p>
            </div>
            <div className="mt-6 pt-4 border-t border-slate-800/80 flex items-center justify-between text-xs">
              <span className="text-slate-400">
                Spec Status: <strong className="text-emerald-300">OpenAPI 3.0</strong>
              </span>
              <span className="font-semibold text-emerald-400 group-hover:underline">
                Open API Docs
              </span>
            </div>
          </Link>
        </div>

        {/* Infrastructure & DevOps Services Section */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-bold text-white">
                Infrastructure & Monitoring Services
              </h2>
              <p className="text-xs text-slate-400">
                Direct access to database administration, container logs,缓存/Redis state, and API specifications
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Adminer Button Card */}
            <Link
              href="/admin/adminer"
              className="group bg-gradient-to-br from-slate-900 to-blue-950/30 border border-slate-800 hover:border-blue-500/60 rounded-2xl p-5 transition shadow-lg flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between">
                  <span className="px-2.5 py-1 rounded-md text-xs font-semibold bg-blue-500/10 text-blue-300 border border-blue-500/30">
                    Database GUI
                  </span>
                  <span className="text-xs font-mono text-slate-400 group-hover:text-blue-300 transition">
                    /admin/adminer →
                  </span>
                </div>
                <h3 className="text-base font-bold text-white mt-3 group-hover:text-blue-300 transition">
                  🗄️ Adminer
                </h3>
                <p className="text-xs text-slate-400 mt-1.5">
                  Inspect database tables, run SQL queries, and manage relational schemas.
                </p>
              </div>
              <div className="mt-4 pt-3 border-t border-slate-800/80 flex items-center justify-between text-xs">
                <span className="text-slate-500 font-mono">PostgreSQL / MySQL</span>
                <span className="font-semibold text-blue-400 group-hover:underline">
                  Launch Adminer
                </span>
              </div>
            </Link>

            {/* Dozzle Button Card */}
            <Link
              href="/admin/dozzle"
              className="group bg-gradient-to-br from-slate-900 to-orange-950/30 border border-slate-800 hover:border-orange-500/60 rounded-2xl p-5 transition shadow-lg flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between">
                  <span className="px-2.5 py-1 rounded-md text-xs font-semibold bg-orange-500/10 text-orange-300 border border-orange-500/30">
                    Container Logs
                  </span>
                  <span className="text-xs font-mono text-slate-400 group-hover:text-orange-300 transition">
                    /admin/dozzle →
                  </span>
                </div>
                <h3 className="text-base font-bold text-white mt-3 group-hover:text-orange-300 transition">
                  📋 Dozzle
                </h3>
                <p className="text-xs text-slate-400 mt-1.5">
                  Monitor real-time Docker container stdout/stderr logs and search error traces.
                </p>
              </div>
              <div className="mt-4 pt-3 border-t border-slate-800/80 flex items-center justify-between text-xs">
                <span className="text-slate-500 font-mono">Live Log Viewer</span>
                <span className="font-semibold text-orange-400 group-hover:underline">
                  Launch Dozzle
                </span>
              </div>
            </Link>

            {/* RedisInsight Button Card */}
            <Link
              href="/admin/redis-insight"
              className="group bg-gradient-to-br from-slate-900 to-red-950/30 border border-slate-800 hover:border-red-500/60 rounded-2xl p-5 transition shadow-lg flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between">
                  <span className="px-2.5 py-1 rounded-md text-xs font-semibold bg-red-500/10 text-red-300 border border-red-500/30">
                    Cache & Pub/Sub
                  </span>
                  <span className="text-xs font-mono text-slate-400 group-hover:text-red-300 transition">
                    /admin/redis-insight →
                  </span>
                </div>
                <h3 className="text-base font-bold text-white mt-3 group-hover:text-red-300 transition">
                  ⚡ RedisInsight
                </h3>
                <p className="text-xs text-slate-400 mt-1.5">
                  Browse Redis keys, TTLs, game lobby state, memory usage, and CLI commands.
                </p>
              </div>
              <div className="mt-4 pt-3 border-t border-slate-800/80 flex items-center justify-between text-xs">
                <span className="text-slate-500 font-mono">In-Memory Store</span>
                <span className="font-semibold text-red-400 group-hover:underline">
                  Launch RedisInsight
                </span>
              </div>
            </Link>

            {/* Internal API Docs Button Card */}
            <Link
              href="/admin/api-docs"
              className="group bg-gradient-to-br from-slate-900 to-emerald-950/30 border border-slate-800 hover:border-emerald-500/60 rounded-2xl p-5 transition shadow-lg flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between">
                  <span className="px-2.5 py-1 rounded-md text-xs font-semibold bg-emerald-500/10 text-emerald-300 border border-emerald-500/30">
                    API Reference
                  </span>
                  <span className="text-xs font-mono text-slate-400 group-hover:text-emerald-300 transition">
                    /admin/api-docs →
                  </span>
                </div>
                <h3 className="text-base font-bold text-white mt-3 group-hover:text-emerald-300 transition">
                  📖 API Documentation
                </h3>
                <p className="text-xs text-slate-400 mt-1.5">
                  View full REST API endpoints, request payloads, and authentication headers.
                </p>
              </div>
              <div className="mt-4 pt-3 border-t border-slate-800/80 flex items-center justify-between text-xs">
                <span className="text-slate-500 font-mono">Swagger / OpenAPI</span>
                <span className="font-semibold text-emerald-400 group-hover:underline">
                  View Docs
                </span>
              </div>
            </Link>
          </div>
        </div>

        {/* Live System Metrics Row */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
          <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-5">
            <span className="text-xs font-medium text-slate-400 uppercase tracking-wider">
              Total Users
            </span>
            <div className="mt-2 flex items-baseline justify-between">
              <span className="text-3xl font-extrabold text-white">
                {loading ? "—" : totalUsers}
              </span>
              <span className="text-xs font-mono text-slate-500">
                /user/dev/totalCount
              </span>
            </div>
          </div>

          <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-5">
            <span className="text-xs font-medium text-slate-400 uppercase tracking-wider">
              Total Titles
            </span>
            <div className="mt-2 flex items-baseline justify-between">
              <span className="text-3xl font-extrabold text-amber-400">
                {loading ? "—" : titles.length}
              </span>
              <span className="text-xs font-mono text-slate-500">
                /title/all
              </span>
            </div>
          </div>

          <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-5">
            <span className="text-xs font-medium text-slate-400 uppercase tracking-wider">
              Achievements
            </span>
            <div className="mt-2 flex items-baseline justify-between">
              <span className="text-3xl font-extrabold text-purple-400">
                {loading ? "—" : totalAchievements || recentAchievements.length}
              </span>
              <span className="text-xs font-mono text-slate-500">
                /achievements/allTotalCount
              </span>
            </div>
          </div>

          <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-5">
            <span className="text-xs font-medium text-slate-400 uppercase tracking-wider">
              Trophies
            </span>
            <div className="mt-2 flex items-baseline justify-between">
              <span className="text-3xl font-extrabold text-rose-400">
                {loading ? "—" : totalTrophies || recentTrophies.length}
              </span>
              <span className="text-xs font-mono text-slate-500">
                /trophies/allTotalCount
              </span>
            </div>
          </div>

          <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-5">
            <span className="text-xs font-medium text-slate-400 uppercase tracking-wider">
              Active Lobbies
            </span>
            <div className="mt-2 flex items-baseline justify-between">
              <span className="text-3xl font-extrabold text-emerald-400">
                {loading ? "—" : lobbies.length}
              </span>
              <span className="text-xs font-mono text-slate-500">
                /game/lobby/allRooms
              </span>
            </div>
          </div>

          <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-5">
            <span className="text-xs font-medium text-slate-400 uppercase tracking-wider">
              Backend Health
            </span>
            <div className="mt-2 flex items-baseline justify-between">
              <span className="text-sm font-bold text-indigo-300 truncate max-w-[120px]">
                {backendHello}
              </span>
              <span className="text-xs font-mono text-slate-500">GET /hello</span>
            </div>
          </div>
        </div>

        {/* Recent Activity Previews */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Recent Users Preview */}
          <div className="bg-slate-900/70 border border-slate-800 rounded-2xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-white">Recent Users</h3>
                <p className="text-xs text-slate-400 font-mono">
                  GET /user/dev?limit=5&offset=0
                </p>
              </div>
              <Link
                href="/admin/user_management"
                className="text-xs font-semibold text-indigo-400 hover:text-indigo-300"
              >
                Manage All →
              </Link>
            </div>
            <div className="divide-y divide-slate-800/60">
              {loading ? (
                <div className="p-6 text-center text-xs text-slate-400">
                  Loading users...
                </div>
              ) : recentUsers.length === 0 ? (
                <div className="p-6 text-center text-xs text-slate-400">
                  No users found.
                </div>
              ) : (
                recentUsers.map((u) => (
                  <div
                    key={u.id}
                    className="px-6 py-3.5 flex items-center justify-between text-xs hover:bg-slate-800/30 transition"
                  >
                    <div>
                      <div className="font-semibold text-white">
                        {u.user_profile?.displayName || u.email}
                      </div>
                      <div className="text-slate-400 font-mono">
                        #{u.tagId} • {u.email}
                      </div>
                    </div>
                    <span className="px-2.5 py-0.5 rounded-full font-semibold bg-slate-800 text-slate-300 border border-slate-700">
                      {u.role}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Recent Titles Preview */}
          <div className="bg-slate-900/70 border border-slate-800 rounded-2xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-white">
                  Available Titles
                </h3>
                <p className="text-xs text-slate-400 font-mono">
                  GET /title/all
                </p>
              </div>
              <Link
                href="/admin/title_management"
                className="text-xs font-semibold text-amber-400 hover:text-amber-300"
              >
                Manage All →
              </Link>
            </div>
            <div className="divide-y divide-slate-800/60">
              {loading ? (
                <div className="p-6 text-center text-xs text-slate-400">
                  Loading titles...
                </div>
              ) : titles.length === 0 ? (
                <div className="p-6 text-center text-xs text-slate-400">
                  No titles created yet.
                </div>
              ) : (
                titles.slice(0, 5).map((t) => (
                  <div
                    key={t.id}
                    className="px-6 py-3.5 flex items-center justify-between text-xs hover:bg-slate-800/30 transition"
                  >
                    <div>
                      <span className="inline-flex items-center gap-1 font-semibold text-amber-300">
                        ★ {t.name}
                      </span>
                      <p className="text-slate-400 truncate max-w-xs mt-0.5">
                        {t.description || "No description"}
                      </p>
                    </div>
                    <span className="font-mono text-indigo-300">{t.id}</span>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Recent Achievements Preview */}
          <div className="bg-slate-900/70 border border-slate-800 rounded-2xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-white">
                  Recent Achievements
                </h3>
                <p className="text-xs text-slate-400 font-mono">
                  GET /achievements/dev/all?limit=5&offset=0
                </p>
              </div>
              <Link
                href="/admin/achievement_management"
                className="text-xs font-semibold text-purple-400 hover:text-purple-300"
              >
                Manage All →
              </Link>
            </div>
            <div className="divide-y divide-slate-800/60">
              {loading ? (
                <div className="p-6 text-center text-xs text-slate-400">
                  Loading achievements...
                </div>
              ) : recentAchievements.length === 0 ? (
                <div className="p-6 text-center text-xs text-slate-400">
                  No achievements found.
                </div>
              ) : (
                recentAchievements.slice(0, 5).map((a) => (
                  <div
                    key={a.id}
                    className="px-6 py-3.5 flex items-center justify-between text-xs hover:bg-slate-800/30 transition"
                  >
                    <div>
                      <span className="inline-flex items-center gap-1 font-semibold text-purple-300">
                        ✦ {a.name}
                      </span>
                      <p className="text-slate-400 truncate max-w-xs mt-0.5">
                        {a.condition || a.description || "No condition specified"}
                      </p>
                    </div>
                    <span className="font-mono text-slate-400">{a.id}</span>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Recent Trophies Preview */}
          <div className="bg-slate-900/70 border border-slate-800 rounded-2xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-white">
                  Available Trophies
                </h3>
                <p className="text-xs text-slate-400 font-mono">
                  GET /trophies/dev/all?limit=5&offset=0
                </p>
              </div>
              <Link
                href="/admin/trophy_management"
                className="text-xs font-semibold text-rose-400 hover:text-rose-300"
              >
                Manage All →
              </Link>
            </div>
            <div className="divide-y divide-slate-800/60">
              {loading ? (
                <div className="p-6 text-center text-xs text-slate-400">
                  Loading trophies...
                </div>
              ) : recentTrophies.length === 0 ? (
                <div className="p-6 text-center text-xs text-slate-400">
                  No trophies created yet.
                </div>
              ) : (
                recentTrophies.slice(0, 5).map((tr) => (
                  <div
                    key={tr.id}
                    className="px-6 py-3.5 flex items-center justify-between text-xs hover:bg-slate-800/30 transition"
                  >
                    <div>
                      <span className="inline-flex items-center gap-1 font-semibold text-rose-300">
                        🏆 {tr.name}
                      </span>
                      <p className="text-slate-400 truncate max-w-xs mt-0.5">
                        {tr.description || "No description"}
                      </p>
                    </div>
                    <span className="font-mono text-slate-400">{tr.id}</span>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Top Game Statistics Preview */}
          <div className="bg-slate-900/70 border border-slate-800 rounded-2xl overflow-hidden lg:col-span-2">
            <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-white">
                  Top Ranked Game Statistics
                </h3>
                <p className="text-xs text-slate-400 font-mono">
                  GET /game/statistics?limit=5&offset=0&orderByRank=true
                </p>
              </div>
              <Link
                href="/admin/game_statistic_management"
                className="text-xs font-semibold text-cyan-400 hover:text-cyan-300"
              >
                Open Leaderboard & Lookup →
              </Link>
            </div>
            <div className="divide-y divide-slate-800/60">
              {loading ? (
                <div className="p-6 text-center text-xs text-slate-400">
                  Loading game statistics...
                </div>
              ) : topStats.length === 0 ? (
                <div className="p-6 text-center text-xs text-slate-400">
                  No player statistics recorded yet.
                </div>
              ) : (
                topStats.slice(0, 5).map((stat, idx) => (
                  <div
                    key={String(stat.userId || stat.id || idx)}
                    className="px-6 py-3.5 flex items-center justify-between text-xs hover:bg-slate-800/30 transition"
                  >
                    <div className="flex items-center gap-3">
                      <span className="w-6 h-6 rounded-full bg-cyan-500/10 border border-cyan-500/30 text-cyan-300 font-bold flex items-center justify-center">
                        {idx + 1}
                      </span>
                      <div>
                        <div className="font-semibold text-white">
                          {String(stat.tagId || stat.email || stat.userId || `Player #${idx + 1}`)}
                        </div>
                        <div className="text-slate-400 font-mono">
                          User ID: {String(stat.userId || stat.id || "N/A")}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-3 font-mono">
                      {stat.rank !== undefined && (
                        <span className="px-2.5 py-0.5 rounded-full bg-cyan-950/60 text-cyan-300 border border-cyan-700/50">
                          Rank: {String(stat.rank)}
                        </span>
                      )}
                      {stat.winCount !== undefined && (
                        <span className="text-slate-300">
                          Wins: <strong className="text-white">{String(stat.winCount)}</strong>
                        </span>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
