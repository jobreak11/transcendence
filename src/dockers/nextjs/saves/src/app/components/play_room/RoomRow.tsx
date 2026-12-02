import type { JoinRole, Room } from "../../../lib/types";
import { useTranslations } from "next-intl";

type RoomRowProps = {
  room: Room;
  isJoined: boolean;
  onJoin: (room: Room, role: JoinRole) => void;
  onJumpIn: (room: Room) => void;
};

export default function RoomRow({
  room,
  isJoined,
  onJoin,
  onJumpIn,
}: RoomRowProps) {

  const t = useTranslations();

  return (
    <div className="flex items-center gap-4 border-b border-[#aaa] py-[1%] max-[800px]:items-start max-[520px]:flex-col">
      <div className="relative size-[7vw] min-h-19 min-w-19 overflow-hidden max-[800px]:size-16 max-[800px]:min-h-16 max-[800px]:min-w-16 max-[520px]:self-center">
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-3">
        <div className="grid grid-cols-[1fr_2fr] gap-4 max-[800px]:grid-cols-1">
          <span>{t("lobby.host")}: {room.host}</span>
          <span>{t("lobby.catchphrase")}: {room.catchphrase}</span>
        </div>
        <div className="grid grid-cols-[1fr_2fr_2fr] gap-4 max-[800px]:grid-cols-1">
          <span>
            {t("lobby.private")}:{" "}
            {room.isPrivate ? t("common.yes") : t("common.no")}
          </span>
          <JoinGroup
            label={`${t("lobby.players")}: ${room.players}/${room.maxPlayers}`}
            actionLabel={isJoined ? t("lobby.jumpIn") : t("common.join")}
            onClick={() =>
              isJoined ? onJumpIn(room) : onJoin(room, "player")
            }
          />
          <JoinGroup
            label={`${t("lobby.spectators")}: ${room.spectators}/${room.maxSpectators}`}
            actionLabel={t("lobby.joinSpectators")}
            onClick={isJoined ? undefined : () => onJoin(room, "spectator")}
          />
        </div>
      </div>
    </div>
  );
}

function JoinGroup({
  label,
  actionLabel,
  onClick,
}: {
  label: string;
  actionLabel: string;
  onClick?: () => void;
}) {
  return (
    <span className="flex items-center gap-4 max-[800px]:justify-between">
      <span>{label}</span>
      {onClick && (
        <button
          type="button"
          className="inline-flex cursor-pointer items-center justify-center rounded-lg border-0 bg-red-600 px-2.5 py-2 text-[clamp(14px,calc(6px+2vw),20px)] font-bold text-white hover:bg-red-700 focus-visible:bg-red-700"
          onClick={onClick}
        >
          {actionLabel}
        </button>
      )}
    </span>
  );
}
