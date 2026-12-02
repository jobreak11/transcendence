"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import {
  acceptFriendRequest,
  rejectFriendRequest,
  sendFriendRequest,
  type FriendshipStatus,
} from "../../../lib/friends-api";

type FriendRequestButtonProps = {
  targetTagId: string;
  targetUserId?: string;
  initialStatus?: FriendshipStatus;
};

export default function FriendRequestButton({
  targetTagId,
  targetUserId,
  initialStatus = "NONE",
}: FriendRequestButtonProps) {
  const t = useTranslations("friends");
  const [relationship, setRelationship] =
    useState<FriendshipStatus>(initialStatus);
  const [pendingAction, setPendingAction] = useState<
    "idle" | "sending" | "accepting" | "rejecting"
  >("idle");
  const [error, setError] = useState("");

  useEffect(() => {
    setRelationship(initialStatus);
  }, [initialStatus]);

  if (relationship === "SELF") {
    return null;
  }

  async function handleSendRequest() {
    if (!targetTagId || pendingAction !== "idle" || relationship !== "NONE") {
      return;
    }

    setPendingAction("sending");
    setError("");

    try {
      await sendFriendRequest(targetTagId);
      setRelationship("OUTGOING_PENDING");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : t("unableSendRequest"),
      );
    } finally {
      setPendingAction("idle");
    }
  }

  async function handleAcceptRequest() {
    if (pendingAction !== "idle" || (!targetUserId && !targetTagId)) {
      return;
    }

    setPendingAction("accepting");
    setError("");

    try {
      await acceptFriendRequest(targetUserId ?? "", targetTagId);
      setRelationship("FRIENDS");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : t("unableAcceptRequest"),
      );
    } finally {
      setPendingAction("idle");
    }
  }

  async function handleRejectRequest() {
    if (pendingAction !== "idle" || (!targetUserId && !targetTagId)) {
      return;
    }

    setPendingAction("rejecting");
    setError("");

    try {
      await rejectFriendRequest(targetUserId ?? "", targetTagId);
      setRelationship("NONE");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : t("unableDeclineRequest"),
      );
    } finally {
      setPendingAction("idle");
    }
  }

  return (
    <div className="mt-6 flex flex-col items-center">
      {relationship === "FRIENDS" && (
        <div
          className="inline-flex items-center gap-2 rounded-md border border-amber-300/35 bg-amber-950/50 px-5 py-2 font-semibold text-amber-200"
          role="status"
        >
          <span aria-hidden="true">✓</span>
          <span>{t("friends")}</span>
        </div>
      )}

      {relationship === "OUTGOING_PENDING" && (
        <button
          type="button"
          disabled
          className="inline-flex cursor-not-allowed items-center gap-2 rounded-md border border-white/10 bg-neutral-800 px-5 py-2 font-semibold text-neutral-300"
        >
          <span
            aria-hidden="true"
            className="h-2 w-2 rounded-full bg-amber-400"
          />
          <span>{t("requestSent")}</span>
        </button>
      )}

      {relationship === "INCOMING_PENDING" && (
        <div className="flex flex-col items-center gap-2.5">
          <span className="text-xs font-medium text-amber-200/90">
            {t("sentYouRequest")}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleAcceptRequest}
              disabled={pendingAction !== "idle"}
              className="rounded-md bg-red-700 px-4 py-2 text-sm font-semibold text-white transition hover:bg-red-600 disabled:cursor-not-allowed disabled:bg-neutral-700 disabled:text-neutral-400"
            >
              {pendingAction === "accepting" ? t("accepting") : t("accept")}
            </button>
            <button
              type="button"
              onClick={handleRejectRequest}
              disabled={pendingAction !== "idle"}
              className="rounded-md border border-white/15 bg-neutral-800 px-4 py-2 text-sm font-semibold text-neutral-200 transition hover:bg-neutral-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {pendingAction === "rejecting" ? t("declining") : t("reject")}
            </button>
          </div>
        </div>
      )}

      {relationship === "NONE" && (
        <button
          type="button"
          onClick={handleSendRequest}
          disabled={!targetTagId || pendingAction !== "idle"}
          className="rounded-md bg-red-700 px-5 py-2 font-semibold text-white transition hover:bg-red-600 disabled:cursor-not-allowed disabled:bg-neutral-700 disabled:text-neutral-400"
        >
          {pendingAction === "sending" ? t("sending") : t("addFriend")}
        </button>
      )}

      <span className="sr-only" role="status">
        {relationship === "OUTGOING_PENDING"
          ? t("friendRequestSentAnnouncement")
          : relationship === "FRIENDS"
            ? t("friendsAnnouncement")
            : ""}
      </span>

      {error && (
        <p
          className="mt-2 max-w-64 text-center text-sm text-red-400"
          role="alert"
        >
          {error}
        </p>
      )}
    </div>
  );
}