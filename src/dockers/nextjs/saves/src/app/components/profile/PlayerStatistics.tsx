import { useEffect, useState } from "react";

// import RadarChart from "./RadarChart";

import {
  getMyGameStatistics,
  type UserGameStatisticDto,
  type UserProfileResponse,
} from "../../../lib/profile-api";
import { useFormatter, useTranslations } from "next-intl";

export default function PlayerStatistics({
  profile,
}: {
  profile: UserProfileResponse;
}) {
  const t = useTranslations();
  const formatter = useFormatter();
  const [statistics, setStatistics] =
    useState<UserGameStatisticDto | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let isMounted = true;

    getMyGameStatistics()
      .then((result) => {
        if (isMounted) {
          setStatistics(result);
        }
      })
      .catch((loadError: unknown) => {
        if (isMounted) {
          setError(
            loadError instanceof Error
              ? loadError.message
              : t("profile.unableLoadPlayerStatistics"),
          );
        }
      })
      .finally(() => {
        if (isMounted) {
          setIsLoading(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, [t]);

  const joinedAt = new Date(profile.createdAt);
  const joinedDate = Number.isNaN(joinedAt.getTime())
    ? t("profile.unknownDate")
    : formatter.dateTime(joinedAt, { dateStyle: "medium" });

  const winRate =
    !statistics || statistics.matchPlayed === 0
      ? "0%"
      : `${(
          (statistics.totalMatchesWon /
            statistics.matchPlayed) *
          100
        ).toFixed(1)}%`;

  return (
    <section className="content active">
      <div className="blogbox">
        <div className="full-card-column">
          <div className="responsive-table-wrap">
            {isLoading ? (
              <p role="status">{t("profile.loadingPlayerStatistics")}</p>
            ) : error ? (
              <p role="alert">{error}</p>
            ) : (
              <table className="statistics-table">
                <tbody>
                  <tr>
                    <td>
                      {t("profile.joined")}:{" "}
                      {joinedDate}
                    </td>

                    <td>
                      {t("profile.level")}:{" "}
                      {statistics?.level ?? 0}
                    </td>

                    {/* <td>
                      {dictionary.profile.likes}:{" "}
                    </td> */}
                  </tr>

                  <tr>
                    <td>
                      {t("profile.matchesPlayed")}:{" "}
                      {statistics?.matchPlayed ?? 0}
                    </td>

                    <td>
                      {t("profile.roundsWon")}:{" "}
                      {statistics?.totalHandsWon ?? 0}
                    </td>

                    <td>
                      {t("profile.winRate")}:{" "}
                      {winRate}
                    </td>
                  </tr>

                  <tr>
                    {/* <td>
                      {dictionary.profile.highestGain}:{" "}
                    </td> */}

                    {/* <td>
                      {dictionary.profile.highestLoss}:{" "}
                    </td> */}

                    <td>
                      {t("profile.highestRank")}:{" "}
                      {statistics?.rankPoint ?? 0}
                    </td>
                  </tr>
                </tbody>
              </table>
            )}
          </div>

          <br />
          <hr />
          <br />

          {/* <div className="chart-panel">
            {dictionary.profile.playstyle}
            <RadarChart />
          </div> */}
        </div>
      </div>
    </section>
  );
}

