"use client";

import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import type { FormEvent, ReactNode } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useFormatter, useTranslations } from "next-intl";
import { signOut } from "../../../../lib/auth";
import type { GetLobbyPublicDto } from "../../../../types/dto";
import { useMainSocket } from "../../_context/useMainSocket";
import { LobbyEvent } from "../../../../websocket-events/main/lobby/lobby-events";
import { ChatEvent } from "../../../../websocket-events/main/chat/chat-events";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isLobbyResponse(value: unknown): value is GetLobbyPublicDto {
  if (
    !isRecord(value)
    || !isRecord(value.details)
    || !isRecord(value.gameSettings)
    || !isRecord(value.generalSettings)
  ) {
    return false;
  }

  return typeof value.details.roomPinId === "string"
    && typeof value.details.createdAt === "string"
    && (value.details.gameRoomId === null
      || typeof value.details.gameRoomId === "string")
    && (value.details.createdByUserId === null
      || typeof value.details.createdByUserId === "string")
    && (value.details.hostUserId === null
      || typeof value.details.hostUserId === "string")
    && typeof value.details.chatRoomId === "string"
    && typeof value.details.hostDisplayName === "string"
    && typeof value.details.currentPlayerCount === "number"
    && (value.details.currentSpectatorCount === undefined
      || typeof value.details.currentSpectatorCount === "number")
    && typeof value.details.roomStatus === "string"
    && typeof value.gameSettings.maxPlayer === "number"
    && typeof value.gameSettings.maxSpectator === "number"
    && typeof value.gameSettings.format === "string"
    && typeof value.gameSettings.startingChips === "number"
    && typeof value.gameSettings.bigBlind === "number"
    && (value.gameSettings.ante === null
      || typeof value.gameSettings.ante === "number")
    && (value.generalSettings.catchPhrase === null
      || typeof value.generalSettings.catchPhrase === "string")
    && typeof value.generalSettings.roomType === "string"
    && typeof value.generalSettings.hasPassword === "boolean";
}

type LobbyMemberProfile = {
  userId: string;
  tagId: string;
  displayName: string;
};

type LobbyMembers = {
  playerList: string[];
  spectatorList: string[];
  readyPlayerList: string[];
  playerProfileList: LobbyMemberProfile[];
  spectatorProfileList: LobbyMemberProfile[];
};

function isLobbyMemberProfile(value: unknown): value is LobbyMemberProfile {
  return isRecord(value)
    && typeof value.userId === "string"
    && typeof value.tagId === "string"
    && typeof value.displayName === "string";
}

function isLobbyMembers(value: unknown): value is LobbyMembers {
  return isRecord(value)
    && Array.isArray(value.playerList)
    && value.playerList.every((name) => typeof name === "string")
    && Array.isArray(value.spectatorList)
    && value.spectatorList.every((name) => typeof name === "string")
    && Array.isArray(value.readyPlayerList)
    && value.readyPlayerList.every((name) => typeof name === "string")
    && Array.isArray(value.playerProfileList)
    && value.playerProfileList.every(isLobbyMemberProfile)
    && Array.isArray(value.spectatorProfileList)
    && value.spectatorProfileList.every(isLobbyMemberProfile);
}

function getUserIdFromToken(token?: string): string | null {
  if (!token) return null;

  try {
    const payload = token.split(".")[1];
    if (!payload) return null;

    const base64 = payload.replace(/-/g, "+").replace(/_/g, "/");
    const decoded: unknown = JSON.parse(
      atob(base64.padEnd(Math.ceil(base64.length / 4) * 4, "=")),
    );
    if (isRecord(decoded) && typeof decoded.sub === "string") {
      return decoded.sub;
    }
  } catch {
    return null;
  }

  return null;
}

function LobbyPanel({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <section className="min-w-0">
      <h2 className="rounded-t-lg border-b border-neutral-950 bg-neutral-900 px-4 py-3 text-lg font-semibold sm:text-xl">
        {title}
      </h2>
      <div className="rounded-b-lg border-4 border-neutral-900 bg-neutral-950/75 p-4 sm:p-6">
        {children}
      </div>
    </section>
  );
}

function LobbyRoster({
  names,
  readyNames = [],
  profileList,
  currentUserId,
  isHost,
  isWaiting,
  isSubmitting,
  onAssignHost,
  isLoading,
}: {
  names: string[];
  readyNames?: string[];
  profileList: LobbyMemberProfile[];
  currentUserId: string | null;
  isHost: boolean;
  isWaiting: boolean;
  isSubmitting: boolean;
  onAssignHost: (targetUserId: string) => void;
  isLoading: boolean;
}) {
  const t = useTranslations("lobby");
  return (
    <ul className="mx-auto min-h-60 w-full max-w-2xl content-start text-sm sm:text-base">
      {isLoading ? (
        <li className="flex min-h-12 items-center px-2 text-neutral-400">
          {t("loadingMembers")}
        </li>
      ) : names.length > 0 ? names.map((name, index) => {
        const member = profileList[index];
        return (
          <li
            key={`${name}-${index}`}
            className="flex min-h-12 items-center border-b border-white/10 px-2"
          >
            <span
              className={readyNames.includes(name) ? "font-semibold text-emerald-400" : ""}
              title={readyNames.includes(name) ? t("readyState") : undefined}
            >
              {name}
            </span>
            {member
              && currentUserId !== null
              && member.userId !== currentUserId
              && member.tagId && (
                <Link
                  href={`/profile/${encodeURIComponent(member.tagId)}`}
                  className="ml-2 inline-flex size-8 items-center justify-center rounded-md text-amber-200 transition hover:bg-white/10 hover:text-amber-100"
                  aria-label={t("viewProfile", { name: member.displayName })}
                  title={t("viewProfile", { name: member.displayName })}
                >
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 24 24"
                    fill="none"
                    className="size-5"
                  >
                    <circle
                      cx="12"
                      cy="8"
                      r="3.5"
                      stroke="currentColor"
                      strokeWidth="1.8"
                    />
                    <path
                      d="M5.5 20v-1.5a6.5 6.5 0 0 1 13 0V20"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                    />
                  </svg>
                </Link>
              )}
            {isHost
              && isWaiting
              && member
              && currentUserId !== null
              && member.userId !== currentUserId && (
                <button
                  type="button"
                  className="ml-1 inline-flex size-8 items-center justify-center rounded-md text-amber-200 transition hover:bg-white/10 hover:text-amber-100 disabled:cursor-not-allowed disabled:opacity-50"
                  aria-label={t("assignHost", { name: member.displayName })}
                  title={t("assignHost", { name: member.displayName })}
                  disabled={isSubmitting}
                  onClick={() => onAssignHost(member.userId)}
                >
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 24 24"
                    fill="none"
                    className="size-5"
                  >
                    <path
                      d="m3 7 5 4 4-7 4 7 5-4-2 12H5L3 7Z"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      strokeLinejoin="round"
                    />
                    <path
                      d="M5 22h14"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                    />
                  </svg>
                </button>
              )}
          </li>
        );
      }) : (
        <li className="flex min-h-12 items-center px-2 text-neutral-400">
          {t("noMembersYet")}
        </li>
      )}
    </ul>
  );
}

type LobbyChatMessage = {
  id: string;
  senderUserId: string | null;
  messageText: string;
  type: "USER_MESSAGE" | "SYSTEM_MESSAGE";
  createdAt: string;
  createdAtMs: number;
};

const CHAT_EMOJIS = [
  '😀', '😂', '🥹', '😎', '😭', '😡', '🤔', '🫡',
  '👍', '👎', '🔥', '❤️', '🎉', '🙏', '👀', '💀',
];

function parseLobbyChatMessage(
  value: unknown,
  chatRoomId: string,
): LobbyChatMessage | null {
  if (
    !isRecord(value)
    || typeof value.messageText !== "string"
    || (value.userId !== null && typeof value.userId !== "string")
    || (value.type !== "USER_MESSAGE" && value.type !== "SYSTEM_MESSAGE")
    || typeof value.createdAt !== "string"
  ) {
    return null;
  }

  const createdAtMs = Date.parse(value.createdAt);
  if (!Number.isFinite(createdAtMs)) return null;

  const senderUserId: string | null = typeof value.userId !== "string" ? null : value.userId;
  return {
    id: `${chatRoomId}-${senderUserId ?? "System"}-${createdAtMs}-${value.messageText}`,
    senderUserId,
    messageText: value.messageText,
    type: value.type,
    createdAt: value.createdAt,
    createdAtMs,
  };
}

function mergeLobbyChatMessages(
  current: LobbyChatMessage[],
  incoming: LobbyChatMessage[],
): LobbyChatMessage[] {
  const messages = new Map(current.map((message) => [message.id, message]));
  for (const message of incoming) messages.set(message.id, message);
  return [...messages.values()]
    .sort((messageA, messageB) => messageA.createdAtMs - messageB.createdAtMs)
    .slice(-250);
}

function LobbyChat({ chatRoomId }: { chatRoomId: string }) {
  const t = useTranslations("lobby");
  const format = useFormatter();
  const { socket, isConnected, accessToken } = useMainSocket();
  const [messages, setMessages] = useState<LobbyChatMessage[]>([]);
  const [memberNames, setMemberNames] = useState<Record<string, string>>({});
  const [messageText, setMessageText] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [showEmojis, setShowEmojis] = useState(false);
  const [chatError, setChatError] = useState("");
  const messagesRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const emojiPanelRef = useRef<HTMLDivElement>(null);
  const fetchedUserIds = useRef(new Set<string>());

  const addMessage = useCallback((message: LobbyChatMessage) => {
    setMessages((current) => mergeLobbyChatMessages(current, [message]));
  }, []);

  useEffect(() => {
    if (!isConnected) return;

    const controller = new AbortController();
    setMessages([]);
    setChatError("");

    async function loadHistory() {
      try {
        const headers = new Headers();
        if (accessToken) headers.set("Authorization", `Bearer ${accessToken}`);
        const response = await fetch(
          `/api/chat/message?chatRoomId=${encodeURIComponent(chatRoomId)}`,
          { cache: "no-store", headers, signal: controller.signal },
        );
        const payload: unknown = await response.json();

        if (!response.ok) {
          const message = isRecord(payload) && typeof payload.message === "string"
            ? payload.message
            : t("lobbyChatLoadFailedWithStatus", { status: response.status });
          throw new Error(message);
        }
        if (!Array.isArray(payload)) {
          throw new Error(t("invalidLobbyChatHistory"));
        }

        const history = payload.map((item) =>
          parseLobbyChatMessage(item, chatRoomId),
        );
        if (history.some((message) => message === null)) {
          throw new Error(t("invalidLobbyChatHistory"));
        }

        setMessages((current) =>
          mergeLobbyChatMessages(
            current,
            history.filter((message): message is LobbyChatMessage => message !== null),
          ),
        );
      } catch (loadError) {
        if (controller.signal.aborted) return;
        setChatError(
          loadError instanceof Error
            ? loadError.message
            : t("lobbyChatLoadFailed"),
        );
      }
    }

    void loadHistory();
    return () => controller.abort();
  }, [accessToken, chatRoomId, isConnected, t]);

  useEffect(() => {
    if (!socket || !isConnected) return;

    const handleIncomingMessage = (payload: unknown) => {
      if (!isRecord(payload) || payload.chatRoomId !== chatRoomId) return;
      const message = parseLobbyChatMessage(payload, chatRoomId);
      if (message) addMessage(message);
    };

    socket.on(ChatEvent.message.to_client.event_name, handleIncomingMessage);
    return () => {
      socket.off(ChatEvent.message.to_client.event_name, handleIncomingMessage);
    };
  }, [addMessage, chatRoomId, isConnected, socket]);

  const loadMemberName = useCallback(async (userId: string) => {
    const headers = new Headers();
    if (accessToken) headers.set("Authorization", `Bearer ${accessToken}`);

    const response = await fetch(
      `/api/user/profile?id=${encodeURIComponent(userId)}`,
      { headers },
    );
    const payload: unknown = await response.json();
    if (!response.ok) {
      throw new Error(t("chatMemberLoadFailedWithStatus", { status: response.status }));
    }
    if (!isRecord(payload)) {
      throw new Error(t("invalidChatMember"));
    }

    const profile = isRecord(payload.user_profile) ? payload.user_profile : null;
    const displayName = profile && typeof profile.displayName === "string"
      ? profile.displayName.trim()
      : "";
    const tagId = typeof payload.tagId === "string" ? payload.tagId.trim() : "";
    if (displayName || tagId) {
      setMemberNames((current) => ({
        ...current,
        [userId]: displayName || tagId,
      }));
    }
  }, [accessToken, t]);

  useEffect(() => {
    const senderIds = new Set(
      messages
        .map((message) => message.senderUserId)
        .filter((userId): userId is string =>
          Boolean(userId)
          && !memberNames[userId]
          && !fetchedUserIds.current.has(userId),
        ),
    );

    for (const userId of senderIds) {
      fetchedUserIds.current.add(userId);
      void loadMemberName(userId).catch((profileError: unknown) => {
        setChatError(
          profileError instanceof Error
            ? profileError.message
            : t("chatMemberLoadFailed"),
        );
      });
    }
  }, [loadMemberName, memberNames, messages, t]);

  useEffect(() => {
    if (!messagesRef.current) return;
    messagesRef.current.scrollTop = messagesRef.current.scrollHeight;
  }, [messages]);

  useEffect(() => {
    if (!showEmojis) return;

    function handlePointerDown(event: PointerEvent) {
      if (!emojiPanelRef.current?.contains(event.target as Node)) {
        setShowEmojis(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setShowEmojis(false);
        inputRef.current?.focus();
      }
    }

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [showEmojis]);

  function insertEmoji(emoji: string) {
    const input = inputRef.current;
    const cursor = input?.selectionStart ?? messageText.length;
    const nextText = `${messageText.slice(0, cursor)}${emoji}${messageText.slice(cursor)}`;
    setMessageText(nextText);

    requestAnimationFrame(() => {
      inputRef.current?.focus();
      inputRef.current?.setSelectionRange(cursor + emoji.length, cursor + emoji.length);
    });
  }

  function handleSend(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const content = messageText.trim();
    if (!content || !socket || !isConnected || isSending) return;

    setChatError("");
    setIsSending(true);
    socket.timeout(10_000).emit(
      ChatEvent.message.to_server.event_name,
      { chatRoomId, messageText: content },
      (timeoutError: Error | null, payload: unknown) => {
        setIsSending(false);
        if (timeoutError) {
          setChatError(t("lobbyChatLoadTimeout"));
          return;
        }

        const sentMessage = parseLobbyChatMessage(payload, chatRoomId);
        if (!sentMessage) {
          setChatError(t("invalidLobbyChatMessage"));
          return;
        }

        addMessage(sentMessage);
        setMessageText("");
        inputRef.current?.focus();
      },
    );
  }

  return (
    <div className="flex h-80 min-h-60 flex-col gap-3">
      <div
        ref={messagesRef}
        aria-label={t("lobbyChatMessages")}
        aria-live="polite"
        className="flex-1 space-y-3 overflow-y-auto rounded-md bg-black/30 p-3"
      >
        {messages.length === 0 ? (
          <p className="text-sm text-neutral-400">
            {isConnected ? t("noMessagesSayHello") : t("connectingLobbyChat")}
          </p>
        ) : messages.map((message) => {
          const senderName = message.senderUserId
            ? memberNames[message.senderUserId] || message.senderUserId.slice(0, 8)
            : t("system");

          return (
            <article key={message.id} className="break-words text-sm">
              <p className="text-xs text-neutral-400">
                <span className="font-semibold text-amber-200">{senderName}</span>
                {" · "}
                {format.dateTime(new Date(message.createdAtMs), {
                  hour: "2-digit",
                  minute: "2-digit",
                  second: "2-digit",
                })}
              </p>
              <p className={message.type === "SYSTEM_MESSAGE" ? "text-amber-300" : "text-white"}>
                {message.messageText}
              </p>
            </article>
          );
        })}
      </div>

      {chatError && (
        <p className="text-sm text-amber-200" role="alert">
          {chatError}
        </p>
      )}

      <form onSubmit={handleSend} className="flex items-center gap-2">
        <input
          ref={inputRef}
          aria-label={t("messageLobbyMembers")}
          autoComplete="off"
          maxLength={5000}
          value={messageText}
          onChange={(event) => setMessageText(event.target.value)}
          disabled={!isConnected || isSending}
          placeholder={isConnected ? t("messageEveryoneInRoom") : t("connecting")}
          className="min-w-0 flex-1 rounded-md border border-white/15 bg-black/40 px-3 py-2 text-sm text-white placeholder:text-neutral-500 focus-visible:outline-2 focus-visible:outline-amber-300 disabled:opacity-50"
        />
        <div ref={emojiPanelRef} className="relative">
          <button
            type="button"
            aria-label={t("chooseEmoji")}
            aria-expanded={showEmojis}
            onClick={() => setShowEmojis((visible) => !visible)}
            className="rounded-md border border-white/15 bg-black/40 px-3 py-2 text-lg leading-none transition hover:border-amber-300/60 hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-300"
          >
            😊
          </button>
          {showEmojis && (
            <div
              role="dialog"
              aria-label={t("chooseEmoji")}
              className="absolute bottom-full right-0 z-20 mb-2 w-[268px] rounded-lg border border-amber-300/20 bg-neutral-950 p-2 shadow-2xl shadow-black"
            >
              <div className="mb-2 flex items-center justify-between px-1">
                <span className="text-xs font-semibold uppercase tracking-wider text-neutral-400">
                  {t("chooseEmoji")}
                </span>
                <button
                  type="button"
                  aria-label={t("chooseEmoji")}
                  onClick={() => setShowEmojis(false)}
                  className="flex size-7 items-center justify-center rounded-md text-lg text-neutral-400 transition hover:bg-white/10 hover:text-white"
                >
                  ×
                </button>
              </div>
              <div className="grid grid-cols-6 gap-1">
                {CHAT_EMOJIS.map((emoji) => (
                  <button
                    key={emoji}
                    type="button"
                    aria-label={t("addEmoji", { emoji })}
                    onClick={() => insertEmoji(emoji)}
                    className="flex aspect-square items-center justify-center rounded-md text-xl transition hover:scale-105 hover:bg-amber-300/15 focus-visible:outline-2 focus-visible:outline-amber-300"
                  >
                    {emoji}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
        <button
          type="submit"
          disabled={!messageText.trim() || !isConnected || isSending}
          className="rounded-md bg-amber-500 px-4 py-2 text-sm font-semibold text-neutral-950 hover:bg-amber-400 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isSending ? t("sending") : t("send")}
        </button>
      </form>
    </div>
  );
}

function LobbyRoomPageContent() {
  const t = useTranslations("lobby");
  const tc = useTranslations("common");
  const format = useFormatter();
  const router = useRouter();
  const searchParams = useSearchParams();
  const { socket, isConnected, accessToken } = useMainSocket();
  const [lobby, setLobby] = useState<GetLobbyPublicDto | null>(null);
  const [members, setMembers] = useState<LobbyMembers>({
    playerList: [],
    spectatorList: [],
    readyPlayerList: [],
    playerProfileList: [],
    spectatorProfileList: [],
  });
  const [username, setUsername] = useState(t("you"));
  const [isLoading, setIsLoading] = useState(true);
  const [isMembersLoading, setIsMembersLoading] = useState(true);
  const [error, setError] = useState("");
  const [membersError, setMembersError] = useState("");
  const [profileError, setProfileError] = useState("");
  const [actionError, setActionError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const lobbyPinId = searchParams.get("lobbyPinId")?.trim() ?? "";
  const returnedFromMatch = searchParams.get("returnFromMatch") === "1";
  const currentUserId = getUserIdFromToken(accessToken);

  const refreshMembers = useCallback(async (
    lobbyId: string,
    isCurrent: () => boolean = () => true,
    retriesLeft = 2,
  ) => {
    try {
      const response = await fetch(
        `/api/game/lobby/members?lobbyPinId=${encodeURIComponent(lobbyId)}`,
        { cache: "no-store" },
      );
      const body: unknown = await response.json().catch(() => null);

      if (response.status === 403 && retriesLeft > 0) {
        await new Promise((resolve) => setTimeout(resolve, 300));
        if (isCurrent()) {
          return refreshMembers(lobbyId, isCurrent, retriesLeft - 1);
        }
        return;
      }

      if (!response.ok) {
        const errorMessage =
          isRecord(body) && typeof body.message === "string"
            ? body.message
            : t("unableLoadLobbyMembersWithStatus", { status: response.status });
        throw new Error(errorMessage);
      }

      if (!isLobbyMembers(body)) {
        throw new Error(t("invalidLobbyMembers"));
      }

      if (isCurrent()) {
        setMembers(body);
        setMembersError("");
      }
    } catch (loadError) {
      if (isCurrent()) {
        setMembersError(
          loadError instanceof Error
            ? loadError.message
            : t("unableLoadLobbyMembers"),
        );
      }
    } finally {
      if (isCurrent()) setIsMembersLoading(false);
    }
  }, [t]);

  const refreshLobbyDetails = useCallback(async (
    lobbyId: string,
    isCurrent: () => boolean = () => true,
    retriesLeft = 2,
  ) => {
    try {
      const response = await fetch(
        `/api/game/lobby?lobbyPinId=${encodeURIComponent(lobbyId)}`,
        { cache: "no-store" },
      );
      const body: unknown = await response.json().catch(() => null);

      if (response.status === 403 && retriesLeft > 0) {
        await new Promise((resolve) => setTimeout(resolve, 300));
        if (isCurrent()) {
          return refreshLobbyDetails(lobbyId, isCurrent, retriesLeft - 1);
        }
        return;
      }

      if (!response.ok) {
        const errorMessage =
          isRecord(body) && typeof body.message === "string"
            ? body.message
            : t("unableLoadLobbyWithStatus", { status: response.status });
        throw new Error(errorMessage);
      }
      if (!isLobbyResponse(body)) {
        throw new Error(t("invalidLobbyDetails"));
      }

      if (isCurrent()) {
        setLobby(body);
        setError("");
      }
    } catch (loadError) {
      if (isCurrent()) {
        setError(
          loadError instanceof Error
            ? loadError.message
            : t("unableLoadLobby"),
        );
      }
    } finally {
      if (isCurrent()) setIsLoading(false);
    }
  }, [t]);

  // โหลดข้อมูลโปรไฟล์ผู้ใช้ (ไม่ต้องรอ LobbyGuard)
  useEffect(() => {
    let isCurrent = true;

    async function loadUsername() {
      try {
        const response = await fetch("/api/user/profile", { cache: "no-store" });
        const body: unknown = await response.json().catch(() => null);
        if (!response.ok) {
          throw new Error(t("unableLoadProfileWithStatus", { status: response.status }));
        }

        if (!isRecord(body)) {
          throw new Error(t("invalidProfile"));
        }

        const profile = isRecord(body.user_profile) ? body.user_profile : null;
        const displayName =
          profile && typeof profile.displayName === "string"
            ? profile.displayName.trim()
            : "";
        const tagId = typeof body.tagId === "string" ? body.tagId.trim() : "";
        if (isCurrent) setUsername(displayName || tagId || t("you"));
      } catch (loadError) {
        if (isCurrent) {
          setProfileError(
            loadError instanceof Error
              ? loadError.message
              : t("unableLoadProfile"),
          );
        }
      }
    }

    void loadUsername();
    return () => {
      isCurrent = false;
    };
  }, [t]);

  // รอให้ isConnected จาก useMainSocket เป็น true ก่อนเรียก API ที่ติด LobbyGuard
  useEffect(() => {
    if (!lobbyPinId) {
      setError(t("lobbyIdRequired"));
      setIsLoading(false);
      setIsMembersLoading(false);
      return;
    }

    if (!socket || !isConnected) {
      setIsLoading(true);
      setIsMembersLoading(true);
      return;
    }

    let isCurrent = true;
    void refreshLobbyDetails(lobbyPinId, () => isCurrent);
    void refreshMembers(lobbyPinId, () => isCurrent);

    return () => {
      isCurrent = false;
    };
  }, [isConnected, lobbyPinId, refreshLobbyDetails, refreshMembers, socket]);

  useEffect(() => {
    if (!socket || !isConnected || !lobbyPinId) return;

    const onGameStarted = (event: LobbyEvent.game_started.to_client.payload) => {
      if (
        !isRecord(event)
        || typeof event.lobbyPinId !== "string"
        || typeof event.tableSessionId !== "string"
      ) {
        setActionError(t("invalidGameStart"));
        return;
      }
      if (event.lobbyPinId !== lobbyPinId) return;

      router.push(`/game?tableSessionId=${encodeURIComponent(event.tableSessionId)}`);
    };
    const onReadyChanged = (event: LobbyEvent.ready.to_client.payload) => {
      if (
        !isRecord(event)
        || typeof event.lobbyPinId !== "string"
        || typeof event.userId !== "string"
        || typeof event.isReady !== "boolean"
      ) {
        setActionError(t("invalidReadyStatus"));
        setIsSubmitting(false);
        return;
      }
      if (event.lobbyPinId !== lobbyPinId) return;

      if (event.userId === currentUserId) {
        setMembers((currentMembers) => ({
          ...currentMembers,
          readyPlayerList: event.isReady
            ? [...new Set([...currentMembers.readyPlayerList, username])]
            : currentMembers.readyPlayerList.filter((name) => name !== username),
        }));
        setIsSubmitting(false);
      }
      void refreshMembers(lobbyPinId);
    };
    const onMemberChanged = (event: unknown) => {
      if (
        !isRecord(event)
        || typeof event.lobbyPinId !== "string"
        || typeof event.userId !== "string"
        || typeof event.status !== "string"
        || ![
          "MEMBER_JOIN",
          "MEMBER_LEAVE",
          "MEMBER_CHANGE_ROLE",
          "MEMBER_CHANGE_HOST",
        ].includes(event.status)
        || (event.role !== "PLAYER" && event.role !== "SPECTATOR")
      ) {
        setActionError(t("invalidLobbyMemberUpdate"));
        return;
      }
      if (event.lobbyPinId !== lobbyPinId) return;

      void refreshMembers(lobbyPinId);
      void refreshLobbyDetails(lobbyPinId);
    };
    const onSocketException = (exception: unknown) => {
      const message = typeof exception === "string"
        ? exception
        : isRecord(exception) && typeof exception.message === "string"
          ? exception.message
          : t("readyRequestRejected");
      setActionError(message);
      setIsSubmitting(false);
    };

    socket.on(LobbyEvent.game_started.to_client.event_name, onGameStarted);
    socket.on(LobbyEvent.ready.to_client.event_name, onReadyChanged);
    socket.on(LobbyEvent.member_notify.to_client.event_name, onMemberChanged);
    socket.on("exception", onSocketException);
    return () => {
      socket.off(LobbyEvent.game_started.to_client.event_name, onGameStarted);
      socket.off(LobbyEvent.ready.to_client.event_name, onReadyChanged);
      socket.off(LobbyEvent.member_notify.to_client.event_name, onMemberChanged);
      socket.off("exception", onSocketException);
    };
  }, [currentUserId, isConnected, lobbyPinId, refreshLobbyDetails, refreshMembers, router, socket, username, t]);

  useEffect(() => {
    if (returnedFromMatch) return;

    const gameRoomId = lobby?.details.gameRoomId;
    if (lobby?.details.roomStatus !== "PLAYING" || !gameRoomId) return;

    router.replace(`/game?tableSessionId=${encodeURIComponent(gameRoomId)}`);
  }, [lobby, returnedFromMatch, router]);

  const title =
    lobby?.generalSettings.catchPhrase || (lobbyPinId
      ? t("lobbyTitleWithId", { id: lobbyPinId })
      : t("lobbyTitle"));
  const playerCount = lobby?.details.currentPlayerCount ?? 0;
  const spectatorCount = lobby?.details.currentSpectatorCount ?? 0;
  const isHost = Boolean(
    lobby?.details.hostUserId
    && currentUserId
    && lobby.details.hostUserId === currentUserId,
  );
  const isWaiting = lobby?.details.roomStatus === "WAITING";
  const isReady = members.readyPlayerList.includes(username);
  const allPlayersReady = members.readyPlayerList.length
    >= Math.max(0, members.playerList.length - 1);

  function handleReady() {
    if (!socket || !isConnected || !lobbyPinId) {
      setActionError(t("lobbyConnectionUnavailable"));
      return;
    }

    setActionError("");
    setIsSubmitting(true);
    socket.emit(LobbyEvent.ready.to_server.event_name, { lobbyPinId });
  }

  async function handleAssignHost(targetUserId: string) {
    if (!lobbyPinId || !isHost || !isWaiting || isSubmitting || !isConnected) return;

    setActionError("");
    setIsSubmitting(true);
    try {
      const query = new URLSearchParams({ lobbyPinId, targetUserId });
      const response = await fetch(
        `/api/game/lobby/assign-host?${query}`,
        { method: "POST" },
      );
      const body: unknown = await response.json().catch(() => null);
      if (!response.ok) {
        const message = isRecord(body) && typeof body.message === "string"
          ? body.message
          : t("unableAssignLobbyHostWithStatus", { status: response.status });
        throw new Error(message);
      }

      await Promise.all([
        refreshLobbyDetails(lobbyPinId),
        refreshMembers(lobbyPinId),
      ]);
    } catch (assignError) {
      setActionError(
        assignError instanceof Error
          ? assignError.message
          : t("unableAssignLobbyHost"),
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleSwapRole() {
    if (!lobbyPinId || !isWaiting || isSubmitting || !isConnected) return;

    setActionError("");
    setIsSubmitting(true);
    try {
      const response = await fetch(
        `/api/game/lobby/swap-role?lobbyPinId=${encodeURIComponent(lobbyPinId)}`,
        { method: "POST" },
      );
      const body: unknown = await response.json().catch(() => null);
      if (!response.ok) {
        const message = isRecord(body) && typeof body.message === "string"
          ? body.message
          : t("unableSwitchLobbyRoleWithStatus", { status: response.status });
        throw new Error(message);
      }
      if (
        !isRecord(body)
        || (body.role !== "PLAYER" && body.role !== "SPECTATOR")
      ) {
        throw new Error(t("invalidLobbyRole"));
      }

      await Promise.all([
        refreshMembers(lobbyPinId),
        refreshLobbyDetails(lobbyPinId),
      ]);
    } catch (swapError) {
      setActionError(
        swapError instanceof Error
          ? swapError.message
          : t("unableSwitchLobbyRole"),
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleStart() {
    if (!lobbyPinId || !isConnected) return;

    setActionError("");
    setIsSubmitting(true);
    try {
      const response = await fetch(
        `/api/game/lobby/startgame?lobbyPinId=${encodeURIComponent(lobbyPinId)}`,
        { method: "POST" },
      );
      const body: unknown = await response.json().catch(() => null);
      if (!response.ok) {
        const message = isRecord(body) && typeof body.message === "string"
          ? body.message
          : t("unableStartGameWithStatus", { status: response.status });
        throw new Error(message);
      }
      if (
        !isRecord(body)
        || !isRecord(body.details)
        || typeof body.details.gameRoomId !== "string"
      ) {
        throw new Error(t("missingGameRoomId"));
      }

      router.push(`/game?tableSessionId=${encodeURIComponent(body.details.gameRoomId)}`);
    } catch (startError) {
      setActionError(
        startError instanceof Error
          ? startError.message
          : t("unableStartGame"),
      );
      setIsSubmitting(false);
    }
  }

  async function handleLeave() {
    if (!lobbyPinId || !isConnected) return;

    setActionError("");
    setIsSubmitting(true);
    try {
      const response = await fetch(
        `/api/game/lobby/leave?lobbyPinId=${encodeURIComponent(lobbyPinId)}`,
        { method: "DELETE" },
      );
      if (!response.ok) {
        const body: unknown = await response.json().catch(() => null);
        const message = isRecord(body) && typeof body.message === "string"
          ? body.message
          : t("unableLeaveLobbyWithStatus", { status: response.status });
        throw new Error(message);
      }

      router.replace("/lobby");
    } catch (leaveError) {
      setActionError(
        leaveError instanceof Error
          ? leaveError.message
          : t("unableLeaveLobby"),
      );
      setIsSubmitting(false);
    }
  }

  return (
    <main className="min-h-screen bg-black text-white">
      <header className="border-b border-amber-300/20 bg-black/70 shadow-lg">
        <div className="mx-auto flex min-h-20 max-w-7xl flex-wrap items-center gap-x-5 gap-y-2 px-4 py-3 sm:px-8">
          <h1 className="bg-yellow-400 bg-clip-text text-2xl font-bold text-transparent sm:text-4xl">
            {t("lobbyTitle")}
          </h1>
          <p className="max-w-[35vw] break-words bg-yellow-400 bg-clip-text text-lg font-bold text-transparent sm:text-2xl">
            {title}
          </p>
          <div className="ml-auto flex items-center gap-3 sm:gap-6">
            <p className="ml-auto bg-yellow-400 bg-clip-text text-right font-semibold text-transparent sm:text-xl">
              {username}
            </p>
            <form action={signOut}>
              <button
                type="submit"
                className="rounded px-3 py-2 text-sm text-neutral-300 transition hover:bg-white/10 hover:text-red-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-300"
              >
                {tc("logout")}
              </button>
            </form>
          </div>
        </div>
        <div className="h-1 bg-red-600 to-transparent" />
      </header>

      <div className="mx-auto grid w-full max-w-7xl gap-6 px-4 py-6 sm:px-8 sm:py-10">
        {isLoading && (
          <p role="status">
            {!isConnected ? t("connecting") : t("loadingLobbyDetails")}
          </p>
        )}
        {error && (
          <p className="text-amber-200" role="alert">
            {error}
          </p>
        )}
        {profileError && (
          <p className="text-amber-200" role="status">
            {profileError}
          </p>
        )}
        {lobby && (
          <>
            <div className="grid gap-6 lg:grid-cols-2">
              <LobbyPanel
                title={t("playerCountWithMax", {
                  count: playerCount,
                  max: lobby.gameSettings.maxPlayer,
                })}
              >
                <LobbyRoster
                  names={members.playerList}
                  readyNames={members.readyPlayerList}
                  profileList={members.playerProfileList}
                  currentUserId={currentUserId}
                  isHost={isHost}
                  isWaiting={isWaiting}
                  isSubmitting={isSubmitting}
                  onAssignHost={handleAssignHost}
                  isLoading={isMembersLoading}
                />
              </LobbyPanel>

              <LobbyPanel
                title={t("spectatorCountWithMax", {
                  count: spectatorCount,
                  max: lobby.gameSettings.maxSpectator,
                })}
              >
                <LobbyRoster
                  names={members.spectatorList}
                  profileList={members.spectatorProfileList}
                  currentUserId={currentUserId}
                  isHost={isHost}
                  isWaiting={isWaiting}
                  isSubmitting={isSubmitting}
                  onAssignHost={handleAssignHost}
                  isLoading={isMembersLoading}
                />
              </LobbyPanel>
            </div>
            {membersError && (
              <p className="text-amber-200" role="alert">
                {membersError}
              </p>
            )}

            <div className="grid gap-6 lg:grid-cols-2">
              <LobbyPanel title={t("lobbyChatTitle")}>
                <LobbyChat chatRoomId={lobby.details.chatRoomId} />
              </LobbyPanel>

              <section className="flex flex-col justify-center gap-6 rounded-lg p-4 sm:p-6">
                <div>
                  <h2 className="mb-4 text-xl font-bold text-amber-100 sm:text-2xl">
                    {t("lobbyDetails")}
                  </h2>
                  <dl className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-2 sm:text-base">
                    <div>
                      <dt className="sr-only">{t("roomId")}</dt>
                      <dd>{t("roomId")}: {lobby.details.roomPinId}</dd>
                    </div>
                    <div>
                      <dt className="sr-only">{t("status")}</dt>
                      <dd>
  {t("statusLabel", {
    status: lobby.details.roomStatus === "WAITING"
      ? t("roomStatusWaiting")
      : lobby.details.roomStatus === "PLAYING"
        ? t("roomStatusPlaying")
        : lobby.details.roomStatus === "UNAVAILABLE"
          ? t("roomStatusClosed")
          : t("roomStatusUnknown"),
  })}
</dd>
                    </div>
                    <div>
                      <dt className="sr-only">{t("host")}</dt>
                      <dd>{t("hostLabel", { host: lobby.details.hostDisplayName })}</dd>
                    </div>
                    <div>
                      <dt className="sr-only">{t("roomType")}</dt>
                      <dd>
                        {t("roomTypeLabel", {
                          type: lobby.generalSettings.roomType === "RANKED"
                            ? t("rankMode")
                            : lobby.generalSettings.roomType === "TOURNAMENT"
                              ? t("tournament")
                              : t("casual"),
                        })}
                      </dd>
                    </div>
                    <div>
                      <dt className="sr-only">{t("format")}</dt>
                      <dd>{t("formatLabel", {
                        format: lobby.gameSettings.format === "BEGINNER"
                          ? t("beginner")
                          : lobby.gameSettings.format === "PRO"
                            ? t("pro")
                            : lobby.gameSettings.format === "TURBO"
                              ? t("turbo")
                              : lobby.gameSettings.format,
                      })}</dd>
                    </div>
                    <div>
                      <dt className="sr-only">{t("startingChips")}</dt>
                      <dd>{t("startingChipsLabel", { amount: lobby.gameSettings.startingChips })}</dd>
                    </div>
                    <div>
                      <dt className="sr-only">{t("bigBlind")}</dt>
                      <dd>{t("bigBlindLabel", { amount: lobby.gameSettings.bigBlind })}</dd>
                    </div>
                    <div>
                      <dt className="sr-only">{t("ante")}</dt>
                      <dd>{t("anteLabel", {
                        amount: lobby.gameSettings.ante ?? t("anteNone"),
                      })}</dd>
                    </div>
                    <div>
                      <dt className="sr-only">{t("created")}</dt>
                      <dd>
                        {t("createdAt", {
                          date: format.dateTime(new Date(lobby.details.createdAt), {
                            dateStyle: "medium",
                            timeStyle: "short",
                          }),
                        })}
                      </dd>
                    </div>
                  </dl>
                </div>
                <div className="flex flex-col items-end gap-3">
                  <button
                    type="button"
                    onClick={isHost ? handleStart : handleReady}
                    disabled={
                      isSubmitting
                      || !isWaiting
                      || !isConnected
                      || (isHost && (isMembersLoading || !allPlayersReady))
                      || (!isHost && !socket)
                    }
                    className="rounded bg-amber-500 px-5 py-2 font-semibold text-neutral-950 transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                  >
                    {isSubmitting
                      ? (isHost ? t("starting") : t("updating"))
                      : (isHost ? t("start") : (isReady ? t("unready") : t("ready")))}
                  </button>
                  <button
                    type="button"
                    onClick={handleSwapRole}
                    disabled={isSubmitting || !isWaiting || isMembersLoading || !isConnected}
                    className="rounded border border-amber-300/60 px-5 py-2 font-semibold text-amber-100 transition hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                  >
                    {isSubmitting ? t("updating") : t("swap")}
                  </button>
                  {actionError && (
                    <p className="text-right text-sm text-amber-200" role="alert">
                      {actionError}
                    </p>
                  )}
                  <button
                    type="button"
                    onClick={handleLeave}
                    disabled={isSubmitting || !isConnected}
                    className="rounded bg-red-700 px-5 py-2 font-semibold text-white transition hover:bg-red-600 disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-300"
                  >
                    {isSubmitting ? t("pleaseWait") : t("leave")}
                  </button>
                </div>
              </section>
            </div>
          </>
        )}
      </div>
    </main>
  );
}

export default function LobbyRoomPage() {
  return (
    <Suspense fallback={<main className="min-h-screen bg-black text-white" />}>
      <LobbyRoomPageContent />
    </Suspense>
  );
}
