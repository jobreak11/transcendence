"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { useFormatter, useTranslations } from "next-intl";
import ProfileImage from "./ProfileImage";
import FriendRequestsPanel from "../friends/FriendsRequestPanel";
import { getAboutFriends, getAboutTrophies } from "../../../lib/about-api";
import {
  getMyGameStatistics,
  resolveProfileOnlineStatus,
  type UserGameStatisticDto,
  type UserProfileResponse,
} from "../../../lib/profile-api";

type StatisticsState =
  | { status: "loading" }
  | { status: "success"; data: UserGameStatisticDto | null }
  | { status: "error"; message: string };

type MainProfileProps = {
  profile: UserProfileResponse;
};

export default function MainProfile({ profile }: MainProfileProps) {
  const tProfile = useTranslations("profile");
  const tCommon = useTranslations("common");
  const tHistory = useTranslations("history");
  const formatter = useFormatter();

  const { tagId, createdAt, user_profile: details } = profile;
  const selfUserId = profile.userId ?? profile.id;
  const onlineState = resolveProfileOnlineStatus(profile);

  const joinedDate = formatter.dateTime(new Date(createdAt), {
    dateStyle: "medium",
  });

  const [stats, setStats] = useState<StatisticsState>({ status: "loading" });
  const [friendList, setFriendList] = useState<
    Awaited<ReturnType<typeof getAboutFriends>> | null
  >(null);
  const [trophies, setTrophies] = useState<
    Awaited<ReturnType<typeof getAboutTrophies>> | null
  >(null);
  const [friendsError, setFriendsError] = useState("");
  const [trophiesError, setTrophiesError] = useState("");
  const [friendsReloadKey, setFriendsReloadKey] = useState(0);

  const handleFriendRequestHandled = useCallback(() => {
    setFriendsReloadKey((prev) => prev + 1);
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;

    setStats({ status: "loading" });
    setTrophies(null);
    setTrophiesError("");

    void getMyGameStatistics(signal)
      .then((data) => {
        if (!signal.aborted) setStats({ status: "success", data });
      })
      .catch((error: unknown) => {
        if (signal.aborted) return;
        setStats({
          status: "error",
          message:
            error instanceof Error
              ? error.message
              : tProfile("unableLoadPlayerStatistics"),
        });
      });

    void getAboutFriends(signal)
      .then((data) => {
        if (!signal.aborted) setFriendList(data);
      })
      .catch(() => {
        if (!signal.aborted) setFriendsError(tProfile("unableLoadFriends"));
      });

    void getAboutTrophies(signal)
      .then((data) => {
        if (!signal.aborted) setTrophies(data);
      })
      .catch(() => {
        if (!signal.aborted) setTrophiesError(tProfile("unableLoadTrophies"));
      });

    return () => controller.abort();
  }, [tagId, tProfile]);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;

    setFriendList(null);
    setFriendsError("");

    void getAboutFriends(signal)
      .then((data) => {
        if (signal.aborted) return;

        // Filter out any accidental self-entry if selfUserId matches,
        // and prevent linking a friend's card to our own tagId if a proxy dropped `userId`.
        const normalizedFriends = data.friends
          .filter((friend) => !selfUserId || friend.userId !== selfUserId)
          .map((friend) =>
            friend.tagId === tagId
              ? {
                  ...friend,
                  tagId: null,
                  displayName:
                    friend.displayName === details?.displayName
                      ? null
                      : friend.displayName,
                  avatarUrl:
                    friend.avatarUrl === details?.avatarUrl
                      ? null
                      : friend.avatarUrl,
                }
              : friend,
          );

        setFriendList({
          ...data,
          total: normalizedFriends.length,
          friends: normalizedFriends,
        });
      })
      .catch(() => {
        if (!signal.aborted) setFriendsError("Unable to load friends.");
      });

    return () => controller.abort();
  }, [tagId, selfUserId, details?.displayName, details?.avatarUrl, friendsReloadKey]);

  const statistics = stats.status === "success" ? stats.data : null;
  let winRate = "—";

  if (statistics) {
    const { matchPlayed, totalMatchesWon } = statistics;
    winRate =
      matchPlayed === 0
        ? "0%"
        : `${((totalMatchesWon / matchPlayed) * 100).toFixed(1)}%`;
  }

  const statusText =
    onlineState === null ? "—" : onlineState ? "Online" : "Offline";

  return (
    <section className="content active">
      <div className="blogbox profile-card">
        <ProfileImage
          className="large-profile-image"
          imageUrl={details?.avatarUrl}
        />

        <div className="profile-details">
          <div className="responsive-table-wrap">
            {stats.status === "loading" && (
              <p role="status">{tProfile("loadingPlayerStatistics")}</p>
            )}
            {stats.status === "error" && (
              <p role="alert">{stats.message}</p>
            )}

            <table className="aboutme">
              <tbody>
                <tr>
                  <td>
                    {tProfile("joined")}: {joinedDate}
                  </td>
                  <td>
                    {tProfile("level")}: {statistics?.level ?? "—"}
                  </td>
                  <td>
                    {tProfile("status")}: {statusText}
                  </td>
                </tr>
                <tr>
                  <td>
                    {tProfile("matchesPlayed")}:{" "}
                    {statistics?.matchPlayed ?? "—"}
                  </td>
                  <td>
                    {tProfile("roundsWon")}:{" "}
                    {statistics?.totalHandsWon ?? "—"}
                  </td>
                  <td>
                    {tProfile("winRate")}: {winRate}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
          <br />
          <hr />
          <br />
          <div>
            {tProfile("signature")}:{" "}
            {details?.signature?.trim() || tProfile("noSignatureValue")}
          </div>
        </div>
      </div>

      <div className="blogbox collections-card">
        <div className="collection-row">
          <div>
            {tProfile("friends")}
            {friendList ? ` (${friendList.total})` : ""}:
          </div>

          {friendsError && <p role="alert">{friendsError}</p>}
          {!friendList && !friendsError && (
            <p role="status">{tProfile("loadingFriends")}</p>
          )}
          {friendList?.total === 0 && <p>{tCommon("nofriends")}</p>}

          <div className="iconspan flex flex-wrap gap-2">
            {friendList?.friends.map((friend) => {
              const name =
                friend.displayName?.trim()
                || friend.tagId
                || tHistory("unknownPlayer");
              const avatar = (
                <ProfileImage
                  className="h-full w-full"
                  imageUrl={friend.avatarUrl}
                />
              );

              return friend.tagId ? (
                <Link
                  key={friend.userId}
                  href={`/profile/${encodeURIComponent(friend.tagId)}`}
                  className="small-icon block"
                  aria-label={tProfile("viewProfile", { name })}
                  title={name}
                >
                  {avatar}
                </Link>
              ) : (
                <div key={friend.userId} className="small-icon" title={name}>
                  {avatar}
                </div>
              );
            })}
          </div>
        </div>

        <div className="collection-row">
          <div>{tCommon("trophies")}:</div>
          {trophiesError && <p role="alert">{trophiesError}</p>}
          {!trophies && !trophiesError && (
            <p role="status">{tProfile("loadingTrophies")}</p>
          )}
          {trophies?.length === 0 && <p>{tCommon("notrophies")}</p>}

          <div className="iconspan flex flex-wrap gap-2">
            {trophies?.map(({ trophy }) => (
              <div key={trophy.id} className="small-icon" title={trophy.name}>
                {trophy.imageUrl ? (
                  <img
                    src={trophy.imageUrl}
                    alt={trophy.name}
                    className="h-full w-full object-contain"
                  />
                ) : (
                  <span role="img" aria-label={trophy.name}>
                    🏆
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>

      <FriendRequestsPanel onRequestHandled={handleFriendRequestHandled} />
    </section>
  );
}
