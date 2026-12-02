"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import ActionButtons from "./ActionButtons";
import { CardSlot, PlayerHand, PopUpTop, PopUpUnder, SeatIcon } from "./BoardLayout";
import ProfileImage from "../../../components/profile/ProfileImage";
import type { PokerActionType, PublicGameState } from "../types";
import { getMyProfile, type PokerCardTheme } from "../../../../lib/profile-api";

const SEAT_POSITIONS = [
  { seat: "top-[85%] left-[50%]", hand: "top-[70%] left-[50%]" },
  { seat: "top-[82%] left-[18%]", hand: "top-[67%] left-[25%]" },
  { seat: "top-[50%] left-[7%]", hand: "top-[50%] left-[20%]" },
  { seat: "top-[18%] left-[18%]", hand: "top-[33%] left-[25%]" },
  { seat: "top-[15%] left-[50%]", hand: "top-[30%] left-[50%]" },
  { seat: "top-[18%] left-[82%]", hand: "top-[33%] left-[75%]" },
  { seat: "top-[50%] left-[93%]", hand: "top-[50%] left-[80%]" },
  { seat: "top-[82%] left-[82%]", hand: "top-[67%] left-[75%]" },
];

const SEAT_POSITIONS_BY_PLAYER_COUNT: Record<number, typeof SEAT_POSITIONS> = {
  2: [
    SEAT_POSITIONS[0],
    { seat: "top-[15%] left-[50%]", hand: "top-[30%] left-[50%]" },
  ],
  3: [
    SEAT_POSITIONS[0],
    SEAT_POSITIONS[3],
    SEAT_POSITIONS[5],
  ],
  4: [
    SEAT_POSITIONS[0],
    SEAT_POSITIONS[2],
    SEAT_POSITIONS[4],
    SEAT_POSITIONS[6],
  ],
  5: [
    SEAT_POSITIONS[0],
    SEAT_POSITIONS[1],
    SEAT_POSITIONS[3],
    SEAT_POSITIONS[5],
    SEAT_POSITIONS[7],
  ],
  6: [
    SEAT_POSITIONS[0],
    SEAT_POSITIONS[1],
    SEAT_POSITIONS[3],
    SEAT_POSITIONS[4],
    SEAT_POSITIONS[5],
    SEAT_POSITIONS[7],
  ],
};

interface GameTableProps {
  gameState: PublicGameState | null;
  userId: string | null;
  myCards: string[];
  isHandInProgress: boolean;
  isMyTurn: boolean;
  callAmount: number;
  onAction: (actionType: PokerActionType, amount?: number) => void;
}

function CardImage({
  card,
  alt,
  delay = 0,
  theme = "standard",
}: {
  card: string;
  alt: string;
  delay?: number;
  theme?: PokerCardTheme;
}) {
  return (
    <img
      src={`/theme/${theme}/${card}.svg`}
      alt={alt}
      className="deal-card h-full w-full object-contain"
      style={{ animationDelay: `${delay}ms` }}
    />
  );
}

function getCardName(card: string, t: ReturnType<typeof useTranslations<"game">>) {
  const rankCode = card.slice(0, -1);
  const suitCode = card.slice(-1);
  const ranks: Record<string, string> = {
    A: t("cardAce"),
    J: t("cardJack"),
    Q: t("cardQueen"),
    K: t("cardKing"),
  };
  const suits: Record<string, string> = {
    C: t("suitClubs"),
    D: t("suitDiamonds"),
    H: t("suitHearts"),
    S: t("suitSpades"),
  };
  const rank = ranks[rankCode] ?? rankCode;
  const suit = suits[suitCode];

  return suit ? t("cardOfSuit", { rank, suit }) : card;
}

function getBestHandLabel(cards: string[]) {
  const ranksBySymbol: Record<string, number> = {
    T: 10,
    J: 11,
    Q: 12,
    K: 13,
    A: 14,
  };
  const rankFive = (hand: string[]) => {
    const ranks = hand
      .map((card) => ranksBySymbol[card.slice(0, -1)] ?? Number(card.slice(0, -1)))
      .sort((left, right) => right - left);
    if (ranks.some((rank) => !Number.isInteger(rank) || rank < 2 || rank > 14)) {
      return null;
    }

    const flush = hand.every((card) => card.slice(-1) === hand[0].slice(-1));
    const uniqueRanks = [...new Set(ranks)];
    const straightHigh = uniqueRanks.length === 5
      ? uniqueRanks[0] - uniqueRanks[4] === 4
        ? uniqueRanks[0]
        : uniqueRanks.join(",") === "14,5,4,3,2" ? 5 : 0
      : 0;
    const counts = [...new Set(ranks)]
      .map((rank) => ({ rank, count: ranks.filter((value) => value === rank).length }))
      .sort((left, right) => right.count - left.count || right.rank - left.rank);

    if (flush && straightHigh) return 8;
    if (counts[0].count === 4) return 7;
    if (counts[0].count === 3 && counts[1].count === 2) return 6;
    if (flush) return 5;
    if (straightHigh) return 4;
    if (counts[0].count === 3) return 3;
    if (counts[0].count === 2 && counts[1].count === 2) return 2;
    if (counts[0].count === 2) return 1;
    return 0;
  };
  const labels = [
    "High card",
    "One pair",
    "Two pair",
    "Three of a kind",
    "Straight",
    "Flush",
    "Full house",
    "Four of a kind",
    "Straight flush",
  ];
  let bestRank = -1;

  for (let a = 0; a < cards.length - 4; a += 1) {
    for (let b = a + 1; b < cards.length - 3; b += 1) {
      for (let c = b + 1; c < cards.length - 2; c += 1) {
        for (let d = c + 1; d < cards.length - 1; d += 1) {
          for (let e = d + 1; e < cards.length; e += 1) {
            const rank = rankFive([cards[a], cards[b], cards[c], cards[d], cards[e]]);
            if (rank !== null) bestRank = Math.max(bestRank, rank);
          }
        }
      }
    }
  }

  return labels[bestRank] ?? null;
}

export default function GameTable({
  gameState,
  userId,
  myCards,
  isHandInProgress,
  isMyTurn,
  callAmount,
  onAction,
}: GameTableProps) {
  const t = useTranslations("game");
  const [hoveredCard, setHoveredCard] = useState<{
    playerId: string;
    name: string;
  } | null>(null);
  const [cardTheme, setCardTheme] = useState<PokerCardTheme>("standard");

  useEffect(() => {
    getMyProfile()
      .then((profile) => {
        setCardTheme(profile.user_profile?.cardTheme ?? "standard");
      })
      .catch(() => {
        setCardTheme("standard");
      });
  }, []);

  const myPlayer = gameState?.players.find(
    (player) => player.playerId === userId,
  );
  const seatPositions = SEAT_POSITIONS_BY_PLAYER_COUNT[gameState?.players.length ?? 0]
    ?? SEAT_POSITIONS;
  const playersInSeatOrder = (gameState?.players ?? [])
    .map((player, index) => ({
      player,
      seatNumber: player.seatNumber ?? index,
    }))
    .sort((left, right) => left.seatNumber - right.seatNumber);
  const myPlayerIndex = playersInSeatOrder.findIndex(
    ({ player }) => player.playerId === userId,
  );
  const playersStartingFromMe = myPlayerIndex >= 0
    ? [
      ...playersInSeatOrder.slice(myPlayerIndex),
      ...playersInSeatOrder.slice(0, myPlayerIndex),
    ]
    : playersInSeatOrder;

  const getPlayerName = (playerId: string) => {
    return gameState?.playerNames?.[playerId] ?? t("unknownPlayer");
  };
  const matchWinnerId = Object.entries(gameState?.playerPlaces ?? {})
    .find(([, place]) => place === 1)?.[0];
  const myKnownCards = userId
    ? gameState?.revealedCards?.[userId] ?? myCards
    : myCards;
  const bestHandLabel = gameState
    ? getBestHandLabel([...myKnownCards, ...gameState.poolCards])
    : null;

  return (
    <>
      <div className="relative w-[100vw] max-w-[1720px] aspect-[16/9] flex justify-center items-center">
        <div
          id="table"
          className="relative w-[78%] h-[58%] bg-[#0b6b3a] rounded-[160px] border-[20px] border-[#5c3a21] shadow-[inset_0_0_20px_rgba(0,0,0,0.5),0_10px_30px_rgba(0,0,0,0.7)]"
        >
          <div className="absolute left-1/2 top-[34%] flex -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-2">
            <p className="text-xs font-semibold uppercase tracking-wide text-white/80">
              {t("communityCards")}{gameState?.round ? ` · ${gameState.round}` : ""}
            </p>
            <div className="flex h-[10vh] min-h-[48px] gap-1.5">
              {[0, 1, 2, 3, 4].map((cardIndex) => {
                const card = gameState?.poolCards[cardIndex];
                return (
                  <div
                    key={cardIndex}
                    className="group relative aspect-[60/85] h-full border-2 border-dashed border-[#64748b] rounded-[10%] cursor-pointer transition-all duration-200 hover:border-[#f87171]"
                  >
                    {card && (
                      <>
                        <CardImage
                          key={`${gameState?.handId}-${card}`}
                          card={card}
                          alt={t("communityCardAlt", { number: cardIndex + 1 })}
                          delay={cardIndex * 100}
                          theme={cardTheme}
                        />
                        <PopUpUnder>
                          <p className="text-sm font-semibold">{getCardName(card, t)}</p>
                        </PopUpUnder>
                      </>
                    )}
                  </div>
                );
              })}
            </div>
            {bestHandLabel && myKnownCards.length >= 2 && (
              <p aria-live="polite" className="rounded-full bg-black/75 px-3 py-1 text-xs font-bold text-amber-200">
                {t("yourBestHand", { hand: bestHandLabel })}
              </p>
            )}
          </div>
          <div className="absolute bottom-[30%] left-1/2 -translate-x-1/2 text-center">
            <p className="font-bold text-xl">{t("pot", { amount: gameState?.pot ?? 0 })}</p>
            <p className="text-sm">{t("ante", { amount: gameState?.ante ?? 0 })}</p>
            <p className="text-sm">{t("currentBet", { amount: gameState?.currentBet ?? 0 })}</p>
          </div>
        </div>

        {playersStartingFromMe.map(({ player }, playerIndex) => {
          const position = seatPositions[playerIndex];
          if (!position) return null;

          const isMe = player.playerId === userId;
          const cards = player.folded
            ? []
            : gameState.settled
              ? gameState.revealedCards?.[player.playerId] ?? (isMe ? myCards : [])
              : isMe
                ? myCards
                : [];
          const inTurn = gameState.currentPlayerId === player.playerId;
          const displayName = gameState.playerNames?.[player.playerId]
            ?? t("unknownPlayer");

          return (
            <div key={player.playerId}>
              <div
                className={`group absolute h-[11%] aspect-square -translate-x-1/2 -translate-y-1/2 ${hoveredCard?.playerId === player.playerId ? "z-[1000]" : "z-60"} ${position.seat}`}
              >
                {!player.folded && hoveredCard?.playerId === player.playerId && (
                  <div
                    role="tooltip"
                    className="pointer-events-none absolute bottom-full left-1/2 z-[100] mb-2 -translate-x-1/2 whitespace-nowrap rounded-lg border border-white bg-black px-3 py-2 text-sm font-semibold text-white shadow-lg"
                  >
                    {hoveredCard.name}
                  </div>
                )}
                <SeatIcon>
                  <ProfileImage
                    className="h-full w-full rounded-full"
                    imageUrl={gameState.playerAvatars?.[player.playerId] ?? null}
                  />
                  <span
                    className={`absolute bottom-[4%] left-1/2 -translate-x-1/2 truncate rounded-full px-2 py-0.5 text-xs font-bold shadow ${
                      player.folded
                        ? "bg-red-500 text-black"
                        : `max-w-[8rem] bg-black/85 text-white ${
                          inTurn ? "border border-yellow-300 text-yellow-300" : "border border-white/40"
                        }`
                    }`}
                  >
                    {player.folded ? t("folded").toLocaleUpperCase() : displayName}
                  </span>
                  <PopUpTop>
                    <h2 className="font-bold text-sm">{displayName}</h2>
                    <p className="text-xs">{t("stack", { amount: player.stack })}</p>
                    {player.roundContribution !== undefined && (
                      <p className="text-xs">{t("bet", { amount: player.roundContribution })}</p>
                    )}
                    <p className="text-xs">
                      {player.folded
                        ? t("folded")
                        : player.allIn
                          ? t("allInStatus")
                          : inTurn
                            ? t("yourTurn")
                            : t("waiting")}
                    </p>
                  </PopUpTop>
                </SeatIcon>
                {!isMe && (
                  <div
                    aria-label={t("playerChipCount", { name: displayName, count: player.stack })}
                    className="absolute left-1/2 top-full mt-1 -translate-x-1/2 whitespace-nowrap rounded-full border border-emerald-300/50 bg-black/85 px-2 py-0.5 text-xs font-bold text-emerald-200 shadow"
                  >
                    {player.stack} {t("chips")}
                  </div>
                )}
              </div>

              <PlayerHand Position={position.hand}>
                {[0, 1].map((cardIndex) => (
                  <CardSlot key={`${player.playerId}-${cardIndex}`}>
                    <div
                      className="h-full w-full"
                      onMouseEnter={() => {
                        const card = cards[cardIndex];
                        if (card) {
                          setHoveredCard({
                            playerId: player.playerId,
                            name: getCardName(card, t),
                          });
                        }
                      }}
                      onMouseLeave={() => setHoveredCard(null)}
                    >
                      <CardImage
                        key={`${gameState.handId}-${cards[cardIndex] ?? "Back"}`}
                        card={cards[cardIndex] ?? "Back"}
                        alt={cards[cardIndex]
                          ? t("playerCardAlt", { name: displayName, number: cardIndex + 1 })
                          : t("faceDownCard")}
                        delay={(playerIndex * 2 + cardIndex) * 100}
                        theme={cardTheme}
                      />
                    </div>
                  </CardSlot>
                ))}
              </PlayerHand>
            </div>
          );
        })}
      </div>

      {gameState && (
        <div className="fixed bottom-[10vh] left-[53vw] bg-black border-2 border-[#444] rounded-xl px-5 py-3 text-white flex flex-col">
          <span className="text-sm text-[#aaa] uppercase tracking-wide">{t("yourChips")}</span>
          <span className="text-2xl font-bold text-[#2ecc71] font-mono">
            {myPlayer?.stack ?? 0}
          </span>
        </div>
      )}

      {gameState?.settled && (
        <section
          aria-live="polite"
          className="fixed bottom-[12vh] left-1/2 z-70 w-[min(90vw,34rem)] -translate-x-1/2 rounded-xl border border-amber-300/60 bg-black/90 p-4 text-center shadow-xl"
        >
          {gameState.winners?.length ? (
            <ul className="mt-2 space-y-1">
              {gameState.winners.map((winner) => (
                <li key={winner.playerId}>
                  <span className="font-semibold">{getPlayerName(winner.playerId)}</span>
                  {t("won")}
                  <span className="font-bold text-emerald-300">{winner.amount}</span>
                  {winner.hand ? `${t("with")}${winner.hand}` : ""}
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-1 text-sm text-white/75">
              {t("handEndedWithoutShowdown")}
            </p>
          )}
          {gameState.cycleComplete && (
            <p className="mt-2 text-sm text-red-100">
              {t("blindUp")}
            </p>
          )}
          {gameState.matchComplete && (
            <p className="mt-2 text-sm font-semibold text-amber-100">
              {matchWinnerId
                ? t("matchCompleteWinner", { name: getPlayerName(matchWinnerId) })
                : t("matchCompleteNoWinner")}
            </p>
          )}
        </section>
      )}

      {isHandInProgress && isMyTurn && (
        <ActionButtons
          disabled={!isMyTurn}
          callAmount={callAmount}
          stack={myPlayer?.stack ?? 0}
          onAction={onAction}
        />
      )}
    </>
  );
}
