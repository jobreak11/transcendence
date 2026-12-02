export type FriendRecord = {
  userId: string;
  status: string;
  createdAt: string;
  tagId?: string;
  displayName?: string | null;
};

export type FriendshipStatus =
  | "NONE"
  | "OUTGOING_PENDING"
  | "INCOMING_PENDING"
  | "FRIENDS"
  | "SELF";

export type FriendData = {
  receivedRequests: FriendRecord[];
  sentRequests: FriendRecord[];
  acceptedFriends: FriendRecord[];
};

async function friendFetch(path: string, options: RequestInit = {}) {
  const response = await fetch(`/api/friend${path}`, {
    ...options,
    credentials: "same-origin",
    cache: "no-store",
  });

  if (!response.ok) {
    const body = await response.json().catch(() => null);
    const message = body?.message ?? body?.error;
    const fallback =
      response.status === 401
        ? "Sign in to use friend requests."
        : `Friend request failed (${response.status}).`;
    throw new Error(typeof message === "string" ? message : fallback);
  }

  return response;
}

function isStatus(record: FriendRecord, expected: string): boolean {
  return record.status?.trim().toUpperCase() === expected;
}

function dedupeByUserId(records: FriendRecord[]): FriendRecord[] {
  const seen = new Set<string>();
  return records.filter((record) => {
    if (!record?.userId || seen.has(record.userId)) return false;
    seen.add(record.userId);
    return true;
  });
}

export async function getFriendData(signal?: AbortSignal): Promise<FriendData> {
  const response = await friendFetch("", { signal });
  const data = await response.json();

  if (!Array.isArray(data?.receivedRequests)) {
    throw new Error("The server did not return an incoming friend request list.");
  }

  const rawReceived: FriendRecord[] = Array.isArray(data.receivedRequests)
    ? data.receivedRequests
    : [];
  const rawSent: FriendRecord[] = Array.isArray(data.sentRequests)
    ? data.sentRequests
    : [];
  const rawAccepted: FriendRecord[] = Array.isArray(data.acceptedFriends)
    ? data.acceptedFriends
    : [];

  // Only keep strictly ACCEPTED records in acceptedFriends
  const acceptedFriends = dedupeByUserId([
    ...rawAccepted.filter((r) => isStatus(r, "ACCEPTED")),
    ...rawSent.filter((r) => isStatus(r, "ACCEPTED")),
    ...rawReceived.filter((r) => isStatus(r, "ACCEPTED")),
  ]);

  const acceptedUserIds = new Set(acceptedFriends.map((r) => r.userId));

  // Only keep strictly PENDING records that aren't already accepted
  const sentRequests = dedupeByUserId(
    rawSent.filter(
      (r) => isStatus(r, "PENDING") && !acceptedUserIds.has(r.userId),
    ),
  );

  const receivedRequests = dedupeByUserId(
    rawReceived.filter(
      (r) => isStatus(r, "PENDING") && !acceptedUserIds.has(r.userId),
    ),
  );

  return {
    receivedRequests,
    sentRequests,
    acceptedFriends,
  };
}

export function resolveFriendshipStatus(
  friendData: FriendData | null | undefined,
  target: { userId?: string | null; tagId?: string | null },
): FriendshipStatus {
  if (!friendData) {
    return "NONE";
  }

  const matchesTarget = (record: FriendRecord) => {
    const byUserId = Boolean(target.userId && record.userId === target.userId);
    const byTagId = Boolean(
      target.tagId && record.tagId && record.tagId === target.tagId,
    );
    return byUserId || byTagId;
  };

  const isAcceptedFriend =
    friendData.acceptedFriends?.some(
      (record) => matchesTarget(record) && isStatus(record, "ACCEPTED"),
    ) ||
    friendData.sentRequests?.some(
      (record) => matchesTarget(record) && isStatus(record, "ACCEPTED"),
    ) ||
    friendData.receivedRequests?.some(
      (record) => matchesTarget(record) && isStatus(record, "ACCEPTED"),
    );

  if (isAcceptedFriend) {
    return "FRIENDS";
  }

  const hasOutgoingPending = friendData.sentRequests?.some(
    (record) => matchesTarget(record) && isStatus(record, "PENDING"),
  );

  if (hasOutgoingPending) {
    return "OUTGOING_PENDING";
  }

  const hasIncomingPending = friendData.receivedRequests?.some(
    (record) => matchesTarget(record) && isStatus(record, "PENDING"),
  );

  if (hasIncomingPending) {
    return "INCOMING_PENDING";
  }

  return "NONE";
}


export async function sendFriendRequest(targetTagId: string): Promise<void> {
  const query = new URLSearchParams({ targetTagId });
  await friendFetch(`/request?${query}`, { method: "POST" });
}

export async function acceptFriendRequest(
  senderUserId: string,
  targetTagId?: string,
): Promise<void> {
  const query = senderUserId
    ? new URLSearchParams({ targetUserId: senderUserId })
    : new URLSearchParams({ targetTagId: targetTagId ?? "" });
  await friendFetch(`/accept?${query}`, { method: "PATCH" });
}

export async function rejectFriendRequest(
  senderUserId: string,
  targetTagId?: string,
): Promise<void> {
  const query = senderUserId
    ? new URLSearchParams({ targetUserId: senderUserId })
    : new URLSearchParams({ targetTagId: targetTagId ?? "" });
  await friendFetch(`/reject?${query}`, { method: "PATCH" });
}
