"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import ProfileImage from "./ProfileImage";
import { useTranslations } from "next-intl";
import { createApiError } from "../../../lib/profile-api";
import type { components } from "../../../types/api";

type UserGameMatch = components["schemas"]["GetGameMatchDto"];
type MatchHistoryMessages = {
  finalRound: string;
  round: string;
  rankedMode: string;
  tournamentMode: string;
  casualMode: string;
  qualified: string;
  disqualified: string;
  pending: string;
  durationMinutes: (value: number) => string;
  durationSeconds: (value: number) => string;
  ordinalPlace: (place: number) => string;
  gameFormat: (format: string) => string;
  experience: string;
  rankPoints: string;
};

function formatDuration(
  startedAt: string,
  endedAt: string,
  messages: MatchHistoryMessages,
) {
  const durationSeconds = Math.floor(
    (Date.parse(endedAt) - Date.parse(startedAt)) / 1000,
  );

  if (!Number.isFinite(durationSeconds) || durationSeconds < 0) {
    return "—";
  }

  const minutes = Math.floor(durationSeconds / 60);
  const seconds = durationSeconds % 60;
  return `${messages.durationMinutes(minutes)} ${messages.durationSeconds(seconds)}`;
}

function formatPoints(points: number, unit: string) {
  return `${points > 0 ? "+" : ""}${points} ${unit}`;
}

function formatPlacement(
  place: number,
  ordinalPlace: (place: number) => string,
) {
  return ordinalPlace(place);
}

function formatMatchMode(
  match: UserGameMatch,
  messages: MatchHistoryMessages,
) {
  if (match.tournament) {
    const roundLabel = match.tournament.isFinalRound
      ? messages.finalRound
      : `${messages.round} ${match.tournament.roundNumber}`;
    return `${messages.tournamentMode} / ${roundLabel}`;
  }
  if (match.gameMatch.gameType === "CASUAL") {
    return `${messages.casualMode} / ${messages.gameFormat(
      match.gameMatch.gameFormat,
    )}`;
  }
  return match.gameMatch.gameType === "RANKED"
    ? messages.rankedMode
    : match.gameMatch.gameType;
}

function formatMatchResult(
  match: UserGameMatch,
  messages: MatchHistoryMessages,
  ordinalPlace: (place: number) => string,
) {
  if (!match.tournament) {
    return formatPlacement(match.playerPlace, ordinalPlace);
  }
  if (match.tournament.isFinalRound) {
    return formatPlacement(
      match.tournament.playerPlace ?? match.playerPlace,
      ordinalPlace,
    );
  }
  if (match.tournament.status === "QUALIFIED") return messages.qualified;
  if (match.tournament.status === "DISQUALIFIED") return messages.disqualified;
  return messages.pending;
}

export default function MatchHistory() {
  const router = useRouter();
  const t = useTranslations();
  const messages: MatchHistoryMessages = {
    finalRound: t("history.finalRound"),
    round: t("history.round"),
    rankedMode: t("history.rankedMode"),
    tournamentMode: t("history.tournamentMode"),
    casualMode: t("history.casualMode"),
    qualified: t("history.qualified"),
    disqualified: t("history.disqualified"),
    pending: t("history.pending"),
    durationMinutes: (value) => t("history.durationMinutes", { value }),
    durationSeconds: (value) => t("history.durationSeconds", { value }),
    ordinalPlace: (place) => t("history.ordinalPlace", { place }),
    gameFormat: (format) => {
      const formatLabels: Record<string, string> = {
        BEGINNER: t("lobby.beginner"),
        PRO: t("lobby.pro"),
        TURBO: t("lobby.turbo"),
      };
      return formatLabels[format] ?? format;
    },
    experience: t("history.experience"),
    rankPoints: t("history.rankPoints"),
  };
  const [matches, setMatches] = useState<UserGameMatch[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let isMounted = true;

    async function loadMatches() {
      try {
        const response = await fetch(
          "/api/game/matches?limit=1000&offset=0",
          {
            method: "GET",
            credentials: "include",
            cache: "no-store",
            headers: { Accept: "application/json" },
          },
        );

        if (!response.ok) {
          throw await createApiError(response);
        }

        const loadedMatches =
          (await response.json()) as UserGameMatch[];

        if (isMounted) {
          setMatches(loadedMatches);
        }
      } catch (loadError) {
        if (isMounted) {
          setError(
            loadError instanceof Error
              ? loadError.message
              : t("profile.unableLoadMatchHistory"),
          );
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    }

    loadMatches();

    return () => {
      isMounted = false;
    };
  }, [t]);

  return (
    <section className="content active">
      <div className="blogbox history-card">
        {isLoading && <p>{t("profile.loadingMatchHistory")}</p>}
        {error && <p role="alert">{error}</p>}
        {!isLoading && !error && matches.length === 0 && (
          <p>{t("profile.noMatchesFound")}</p>
        )}
        {matches.map((match) => (
          <div className="history-entry" key={match.gameMatchId}>
            <ProfileImage className="history-avatar" />
            <div className="responsive-table-wrap history-table-wrap">
              <table className="history-table">
                <tbody>
                  <tr>
                    <td>
                      {t("history.time")}:{" "}
                      {formatDuration(
                        match.gameMatch.startedAt,
                        match.gameMatch.endedAt,
                        messages,
                      )}
                    </td>
                    <td>
                      {t("history.mode")}:{" "}
                      {formatMatchMode(match, messages)}
                    </td>
                    <td
                      role="link"
                      tabIndex={0}
                      style={{ cursor: "pointer" }}
                      onClick={() =>
                        router.push(`/game/history/${encodeURIComponent(match.gameMatchId)}`)
                      }
                      onKeyDown={(event) => {
                        if (event.key === "Enter") {
                          router.push(
                            `/game/history/${encodeURIComponent(match.gameMatchId)}`,
                          );
                        }
                      }}
                    >
                      {t("history.goToMatch")}
                    </td>
                  </tr>
                  <tr>
                    <td>
                      {t("history.results")}:{" "}
                      {formatMatchResult(
                        match,
                        messages,
                        messages.ordinalPlace,
                      )}
                    </td>
                    <td>
                      {t("history.rounds")}: {match.playCount}
                    </td>
                    <td>
                      {t("history.points")}:{" "}
                      {match.gameMatch.gameType === "RANKED"
                        ? formatPoints(match.rankEarned, messages.rankPoints)
                        : formatPoints(match.expEarned, messages.experience)}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
            <div className="history-avatar">
              <Image
                src={`/img/defaultProfilePic.svg`}
                alt={t("profile.opponent")}
                fill
                sizes="100px"
              />
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
