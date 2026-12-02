"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { useFormatter, useTranslations } from "next-intl";

import FriendsRequestButton from "../friends/FriendsRequestButton";
import ProfileImage from "./ProfileImage";
import {
  getFriendData,
  resolveFriendshipStatus,
  type FriendshipStatus,
} from "../../../lib/friends-api";
import {
  getMyProfile,
  getPublicProfileByTagId,
  resolveProfileOnlineStatus,
  type PublicUserProfileResponse,
} from "../../../lib/profile-api";

type BackButtonProps = {
  fallbackHref?: string;
  label?: string;
  className?: string;
};

export function BackButton({
  fallbackHref = "/lobby",
  label = "Back",
  className = "inline-flex items-center gap-2 text-sm text-neutral-300 transition hover:text-amber-300",
}: BackButtonProps) {
  const router = useRouter();

  const handleBack = () => {
    // Check if there is previous history within the browser session
    if (typeof window !== "undefined" && window.history.length > 1) {
      router.back();
    } else {
      router.push(fallbackHref);
    }
  };

  return (
    <button type="button" onClick={handleBack} className={className}>
      <span aria-hidden="true">←</span>
      {label}
    </button>
  );
}

type PublicProfilePageProps = {
  tagId: string;
};

export default function PublicProfilePage({ tagId }: PublicProfilePageProps) {
  return <PublicProfileContent key={tagId} tagId={tagId} />;
}

function PublicProfileContent({ tagId }: PublicProfilePageProps) {
  const router = useRouter();
  const [friendshipStatus, setFriendshipStatus] =
    useState<FriendshipStatus>("NONE");
  const t = useTranslations();
  const formatter = useFormatter();
  const [profile, setProfile] = useState<PublicUserProfileResponse | null>(null);
  const [avatarVersion, setAvatarVersion] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    let redirectedToOwnProfile = false;

    async function loadProfile() {
      try {
        const [targetProfile, myProfile, friendData] = await Promise.all([
          getPublicProfileByTagId(tagId, controller.signal),
          getMyProfile(controller.signal).catch(() => null),
          getFriendData(controller.signal).catch(() => null),
        ]);

        if (controller.signal.aborted) return;

        const trimmedTagId = tagId.trim();
        const isOwnProfile =
          Boolean(targetProfile.isSelf) ||
          Boolean(
            myProfile?.tagId &&
              (myProfile.tagId === targetProfile.tagId ||
                myProfile.tagId === trimmedTagId),
          );

        if (isOwnProfile) {
          redirectedToOwnProfile = true;
          router.push("/profile");
          return;
        }

        const resolvedUserId =
          targetProfile.userId ??
          targetProfile.id ??
          targetProfile.user_profile?.userId;

        setFriendshipStatus(
          resolveFriendshipStatus(friendData, {
            userId: resolvedUserId,
            tagId: targetProfile.tagId,
          }),
        );
        setProfile(targetProfile);
        setAvatarVersion(Date.now());
             } catch (err) {
        if (!controller.signal.aborted) {
          setError(
            err instanceof Error
              ? err.message
              : t("profile.unableLoadProfile"),
          );
        }
      } finally {
        if (!controller.signal.aborted && !redirectedToOwnProfile) {
          setIsLoading(false);
        }
      }
    }

    void loadProfile();

    return () => controller.abort();
  }, [tagId, t, router]);

  if (isLoading) return <PublicProfileSkeleton />;

  if (error || !profile) {
    return (
      <ProfileError message={error || t("profile.profileNotFound")} />
    );
  }

  const details = profile.user_profile;
  const displayName = details?.displayName?.trim() || profile.tagId;
  const avatarUrl = addAvatarVersion(details?.avatarUrl, avatarVersion);
  const isOnline = Boolean(resolveProfileOnlineStatus(profile));
  const targetUserId =
    profile.userId ?? profile.id ?? profile.user_profile?.userId;
  const pronounLabels: Record<string, string> = {
    "he/him": t("profile.pronounHeHim"),
    "she/her": t("profile.pronounSheHer"),
    "they/them": t("profile.pronounTheyThem"),
    "prefer not to say": t("profile.pronounPreferNotToSay"),
  };
  const pronoun = details?.pronoun
    ? pronounLabels[details.pronoun] ?? details.pronoun
    : t("profile.notSpecified");
  const joinedAt = new Date(profile.createdAt);
  const joinedDate = Number.isNaN(joinedAt.getTime())
    ? t("profile.unknownDate")
    : formatter.dateTime(joinedAt, { dateStyle: "long" });

  return (
    <main className="min-h-screen bg-black bg-[radial-gradient(circle_at_top,rgba(113,63,18,0.28),transparent_38%)] px-4 py-6 text-white sm:px-8 sm:py-10">
      <div className="mx-auto max-w-6xl">
        <nav
          className="mb-6 flex flex-wrap items-center justify-between gap-3"
          aria-label={t("profile.profileNavigation")}
        >

          <BackButton fallbackHref="/lobby" label={t(("profile.backToLobby"))} />
          {/* <Link
            href="/lobby"
            className="inline-flex items-center gap-2 text-sm text-neutral-300 transition hover:text-amber-300"
          >
            <span aria-hidden="true">←</span>
            {t("profile.backToLobby")}
          </Link> */}

          <Link
            href="/profile"
            className="text-sm text-neutral-400 underline-offset-4 transition hover:text-white hover:underline"
          >
            {t("profile.myProfile")}
          </Link>
        </nav>

        <section className="overflow-hidden rounded-2xl border border-amber-300/15 bg-neutral-900/90 shadow-[0_24px_80px_rgba(0,0,0,0.65)]">
          <div className="h-2 w-full bg-linear-to-r from-red-700 via-red-500 to-amber-400" />

          <div className="grid gap-8 p-5 sm:p-8 lg:grid-cols-[280px_1fr]">
            <aside className="flex flex-col items-center">
              <div className="relative aspect-square w-full max-w-64 overflow-hidden rounded-xl border-2 border-amber-300/25 bg-black shadow-xl">
                <ProfileImage
                  className="h-full w-full object-cover object-center"
                  imageUrl={avatarUrl}
                />
                <div className="absolute right-3 bottom-3">
                  <OnlineStatusBadge isOnline={isOnline} />
                </div>
              </div>

              <div className="mt-5 text-center">
                <h1 className="bg-linear-to-b from-yellow-200 via-amber-400 to-amber-700 bg-clip-text text-2xl font-bold text-transparent sm:text-3xl">
                  {displayName}
                </h1>
                <p className="mt-1 text-sm text-neutral-400">
                  @{profile.tagId}
                </p>
                <p className="mt-3 inline-flex rounded-full border border-amber-300/20 bg-amber-950/40 px-4 py-1.5 text-sm font-semibold text-amber-200">
                  {profile.titleName ?? t("profile.noActiveTitle")}
                </p>
              </div>

              <FriendsRequestButton
                targetTagId={profile.tagId}
                targetUserId={targetUserId}
                initialStatus={friendshipStatus}
              />
            </aside>

            <div className="min-w-0">
              <section>
                <SectionTitle>{t("profile.playerInformation")}</SectionTitle>

                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  <InformationCard
                    label={t("profile.displayName")}
                    value={displayName}
                  />
                  <InformationCard
                    label={t("profile.playerId")}
                    value={profile.tagId}
                  />
                  <InformationCard
                    label={t("profile.pronoun")}
                    value={pronoun}
                  />
                  <InformationCard
                    label={t("profile.joined")}
                    value={joinedDate}
                  />
                </div>
              </section>

              <div className="my-8 h-px bg-linear-to-r from-transparent via-neutral-600 to-transparent" />

              <section>
                <SectionTitle>{t("profile.signature")}</SectionTitle>
                <blockquote className="mt-4 rounded-xl border-l-4 border-red-600 bg-black/40 p-5 text-base leading-relaxed text-neutral-200 sm:text-lg">
                  {details?.signature?.trim() ||
                    t("profile.noSignature")}
                </blockquote>
              </section>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}

function OnlineStatusBadge({ isOnline }: { isOnline: boolean }) {
  return (
    <span
      role="status"
      aria-label={isOnline ? "Player is online" : "Player is offline"}
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold backdrop-blur-md ${
        isOnline
          ? "border-emerald-400/35 bg-emerald-950/80 text-emerald-300"
          : "border-white/15 bg-neutral-900/85 text-neutral-400"
      }`}
    >
      <span
        aria-hidden="true"
        className={`h-2 w-2 rounded-full ${
          isOnline
            ? "bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.9)]"
            : "bg-neutral-500"
        }`}
      />
      {isOnline ? "Online" : "Offline"}
    </span>
  );
}

function SectionTitle({ children }: { children: ReactNode }) {
  return (
    <h2 className="text-lg font-bold tracking-wide text-amber-200 sm:text-xl">
      {children}
    </h2>
  );
}

function InformationCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-white/5 bg-black/35 p-4">
      <div className="text-xs font-semibold uppercase tracking-wider text-neutral-500">
        {label}
      </div>
      <div className="mt-1 break-words text-base text-white">{value}</div>
    </div>
  );
}

function ProfileError({ message }: { message: string }) {
  const t = useTranslations();
  return (
    <main className="min-h-screen bg-black px-4 py-12 text-white">
      <div className="mx-auto max-w-xl rounded-xl border border-red-500/30 bg-neutral-900 p-8 text-center shadow-2xl">
        <h1 className="text-2xl font-bold text-red-400">
          {t("profile.profileUnavailable")}
        </h1>
        <p className="mt-3 text-neutral-300" role="alert">{message}</p>
        <Link
          href="/lobby"
          className="mt-6 inline-flex rounded-md bg-red-700 px-5 py-2 font-semibold text-white transition hover:bg-red-600"
        >
          {t("profile.returnToLobby")}
        </Link>
      </div>
    </main>
  );
}

function PublicProfileSkeleton() {
  const t = useTranslations();
  return (
    <main
      aria-busy="true"
      aria-label={t("profile.loadingProfile")}
      className="min-h-screen animate-pulse bg-black px-4 py-10 text-white"
    >
      <div className="mx-auto grid max-w-6xl gap-8 rounded-2xl border border-white/5 bg-neutral-900 p-8 lg:grid-cols-[280px_1fr]">
        <div className="aspect-square w-full rounded-xl bg-neutral-800" />
        <div className="space-y-5">
          <div className="h-8 w-52 rounded bg-neutral-800" />
          <div className="grid gap-3 sm:grid-cols-2">
            {[0, 1, 2, 3].map((item) => (
              <div key={item} className="h-20 rounded-lg bg-neutral-800" />
            ))}
          </div>
          <div className="h-28 rounded-xl bg-neutral-800" />
        </div>
      </div>
    </main>
  );
}

function addAvatarVersion(url: string | null | undefined, version: number) {
  const source = url?.trim();
  if (!source) return null;

  const hashIndex = source.indexOf("#");
  const path = hashIndex < 0 ? source : source.slice(0, hashIndex);
  const hash = hashIndex < 0 ? "" : source.slice(hashIndex);
  const separator = path.includes("?") ? "&" : "?";

  return `${path}${separator}v=${version}${hash}`;
}
