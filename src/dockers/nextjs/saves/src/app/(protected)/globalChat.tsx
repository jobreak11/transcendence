"use client";


import {
  ChatRoomDto,
  FindAllFriendshipsDto,
  ChatMessageDto,
  GetUserProfileDto,
} from '../../types/dto'
import React, { FormEvent, useState, useEffect, useRef, useMemo, useCallback } from 'react';
import Image from 'next/image';
import { useMainSocket } from './_context/useMainSocket';
import { usePathname } from "next/navigation";
import { useRouter } from 'next/navigation';

export interface ChatRoom {
  id: string;
  roomName: string | null;
  visibilityType: 'PUBLIC' | 'PRIVATE' | 'DIRECT_MESSAGE';
  createdAt: string;
}

export interface UnifiedMessage {
  id: string;
  chatRoomId: string;
  roomName: string;
  roomType: string;
  senderUserId: string;
  senderUserName?: string; // <-- Make optional with '?' (or remove if unused)
  message: string;
  type: 'USER_MESSAGE' | 'SYSTEM_MESSAGE' | string;
  timestamp: string;
  rawCreatedAt: number;
}

interface IncomingChatMessagePayload {
  id?: string;
  chatMessageId?: string;
  chatRoomId?: string | null;
  userId?: string | null;
  senderUserId?: string | null;
  messageText?: string;
  message?: string;
  type?: 'USER_MESSAGE' | 'SYSTEM_MESSAGE' | string;
  createdAt?: string | Date;
}

const EMOJI_LIST = [
  '😀', '😂', '🥹', '😎', '😭', '😡', '🤔', '🫡',
  '👍', '👎', '🔥', '❤️', '🎉', '🙏', '👀', '💀',
];

interface EventNotifyPayload {
  notifyStatus: 'JOIN_CHAT' | 'LEAVE_CHAT';
  chatRoomId: string;
}

const PUBLIC_ROOM: ChatRoom = {
  id: 'public',
  roomName: 'Global',
  visibilityType: 'PUBLIC',
  createdAt: new Date(0).toISOString(),
};

function resolveFriendUserId(item: any): string {
  if (!item) return '';
  return (
    item.userId ||
    item.targetUserId ||
    item.friendUserId ||
    item.friendId ||
    item.friend?.id ||
    item.id ||
    ''
  );
}

function buildMessageId(roomId: string, payload: IncomingChatMessagePayload): string {
  if (payload.id) return payload.id;
  if (payload.chatMessageId) return payload.chatMessageId;
  const sender = payload.userId || payload.senderUserId || 'System';
  const timeMs = payload.createdAt ? new Date(payload.createdAt).getTime() : Date.now();
  const text = payload.messageText || payload.message || '';
  return `${roomId}-${sender}-${timeMs}-${text}`;
}

function formatTimestamp(dateInput?: string | Date): { timestamp: string; rawCreatedAt: number } {
  const d = dateInput ? new Date(dateInput) : new Date();
  const isValid = !isNaN(d.getTime());
  return {
    timestamp: isValid
      ? d.toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
        })
      : '--:--:--',
    rawCreatedAt: isValid ? d.getTime() : Date.now(),
  };
}

export default function GlobalChat() {
  const [isOpen, setIsOpen] = useState(false);
  const pathname = usePathname();
  const { socket, isConnected, accessToken } = useMainSocket();
  const [isFriendsOpen, setIsFriendsOpen] = useState(false);

  const [rooms, setRooms] = useState<ChatRoom[]>([PUBLIC_ROOM]);
  const [friends, setFriends] = useState<any[]>([]);
  const [userNames, setUserNames] = useState<Record<string, string>>({});
  const [userTagId, setUserTagId] = useState<Record<string, string>>({});
  const [messages, setMessages] = useState<UnifiedMessage[]>([]);
  const [activeFilter, setActiveFilter] = useState<string>('public');
  const [activeSendRoomId, setActiveSendRoomId] = useState<string>('public');
  const [inputText, setInputText] = useState<string>('');
  const [autoScroll] = useState<boolean>(true);
  const [loadingDmTarget, setLoadingDmTarget] = useState<string | null>(null);

  const chatContainerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const loadedHistoryRooms = useRef<Set<string>>(new Set());
  const roomsRef = useRef<ChatRoom[]>(rooms);
  const fetchedUserIds = useRef<Set<string>>(new Set());
  const fetchedTagIds = useRef<Set<string>>(new Set());
  const router = useRouter();

  const handleEmojiClick = (emoji: string) => {
    if (!isConnected) return;
    setInputText((prev) => prev + emoji);
    inputRef.current?.focus();
  };

  
  useEffect(() => {
    roomsRef.current = rooms;
  }, [rooms]);

  const getAuthHeaders = useCallback((): HeadersInit => {
    return accessToken ? { Authorization: `Bearer ${accessToken}` } : {};
  }, [accessToken]);

  const resolveFriendName = useCallback(
    (item: any): string => {
      if (!item) return 'Unknown';
      const uid = resolveFriendUserId(item);
      return (
         (uid && userNames[uid]) ||
        item.displayName ||
        item.username ||
        item.name ||
        item.friend?.username ||
        (uid ? uid.slice(0, 8) : 'Unknown')
      );
    },
    [userNames]
  );

  const fetchUserProfileName = useCallback(
    async (userId: string) => {
      if (!userId || userId === 'System' || userNames[userId] || fetchedUserIds.current.has(userId)) return;
      fetchedUserIds.current.add(userId);
      try {
        const res = await fetch(`/api/user/profile?userId=${encodeURIComponent(userId)}`, {
          headers: getAuthHeaders(),
        });
        if (!res.ok) return;
        const profile = (await res.json()) as GetUserProfileDto;
        const displayName = profile?.user_profile?.displayName || profile?.tagId;
        if (displayName) {
          setUserNames((prev) => ({ ...prev, [userId]: displayName }));
        }
      } catch {
      }
    },
    [getAuthHeaders, userNames]
  );

  const fetchUserTagId = useCallback(
	async (userId: string): Promise<string | null> => {
		if (!userId || userId === 'System') return null;
		if (userTagId[userId]){
			return userTagId[userId];
		}

		if (fetchedTagIds.current.has(userId)) {
		return null;
		}
		fetchedTagIds.current.add(userId);
		try {
			const res = await fetch(`/api/user/profile?userId=${encodeURIComponent(userId)}`, {
				headers: getAuthHeaders(),
			});
			if (!res.ok) return;
			const profile = (await res.json()) as GetUserProfileDto;
			const TagId = profile?.tagId;
			if (TagId) {
				setUserTagId((prev) => ({...prev, [userId]: TagId}));
			}
			return TagId;
		}
		catch {
		}
	},
	[getAuthHeaders, userTagId]
  )



  
  const fetchRoomHistory = useCallback(
    async (roomId: string, currentRooms = roomsRef.current): Promise<UnifiedMessage[] | null> => {
      if (roomId === 'public') return null;
      try {
        const res = await fetch(`/api/chat/message?chatRoomId=${encodeURIComponent(roomId)}`, {
          headers: getAuthHeaders(),
        });
        if (!res.ok) {
          const errorMsg = await res.text();
          console.error(`Failed to fetch history for room ${roomId}: ${res.status} ${errorMsg}`);
          return null;
        }
        
        const data = (await res.json()) as ChatMessageDto[];
        if (!Array.isArray(data)) return null;

        const targetRoom = currentRooms.find((r) => r.id === roomId);

        return data.map((item: any) => {
          const { timestamp, rawCreatedAt } = formatTimestamp(item.createdAt);
          const resolvedSenderId = item.userId || item.senderUserId || 'System';
          void fetchUserProfileName(resolvedSenderId);
		void fetchUserTagId(resolvedSenderId);

          return {
            id: buildMessageId(roomId, item),
            chatRoomId: roomId,
            roomName: targetRoom?.roomName || roomId.slice(0, 6),
            roomType: targetRoom?.visibilityType || 'PUBLIC',
            senderUserId: resolvedSenderId,
            senderUserName: userNames[resolvedSenderId] || resolvedSenderId, // <-- Now a string!
            message: item.messageText || item.message || '',
            type: item.type || 'USER_MESSAGE',
            timestamp,
            rawCreatedAt,
          };
        });

      } catch (err) {
        console.error(`Failed to fetch history for room ${roomId}:`, err);
        return null;
      }
    },
    [getAuthHeaders]
  );

  const loadFriends = useCallback(async () => {
    try {
      const res = await fetch('/api/friend', {
        headers: getAuthHeaders(),
      });
      if (!res.ok) return;

      const data = (await res.json()) as FindAllFriendshipsDto;
      let acceptedList: any[] = [];

      if (data && Array.isArray(data.acceptedFriends)) {
        acceptedList = data.acceptedFriends;
      } else if (Array.isArray(data)) {
        acceptedList = data.filter((f) => !f.status || f.status === 'ACCEPTED');
      }

      setFriends(acceptedList);
      acceptedList.forEach((f) => {
        const uid = resolveFriendUserId(f);
        if (uid) fetchUserProfileName(uid);
      });
    } catch (err) {
      console.error('Failed to load friends:', err);
    }
  }, [fetchUserProfileName, getAuthHeaders]);

  const handleDirectMessageUser = async (friendItem: any) => {
    const targetUserId = resolveFriendUserId(friendItem);
    if (!targetUserId) return;

    try {
      setLoadingDmTarget(targetUserId);
      const res = await fetch(`/api/chat/dm?targetUserId=${encodeURIComponent(targetUserId)}`, {
        method: 'POST',
        headers: getAuthHeaders(),
      });
      if (!res.ok) return;

      const data = (await res.json()) as ChatRoomDto & { chatRoomId?: string };
      const roomId = data?.id || data?.chatRoomId;

      if (roomId) {
        socket?.emit('newJoinChatRoom', { chatRoomId: roomId });

        const friendLabel = resolveFriendName(friendItem);
        const newRoom: ChatRoom = {
          id: roomId,
          roomName: data.roomName || friendLabel,
          visibilityType: data.visibilityType || 'DIRECT_MESSAGE',
          createdAt: data.createdAt || new Date().toISOString(),
        };

        let nextRoomsSnapshot: ChatRoom[] = [];
        setRooms((prev) => {
          const exists = prev.some((r) => r.id === roomId);
          const updatedRooms = exists
            ? prev.map((r) => (r.id === roomId ? { ...r, roomName: r.roomName || friendLabel } : r))
            : [...prev, newRoom];
          nextRoomsSnapshot = updatedRooms;
          return updatedRooms;
        });

        // ดึงข้อความทันทีเมื่อเปิดแท็บ
        if (!loadedHistoryRooms.current.has(roomId)) {
          const history = await fetchRoomHistory(
            roomId,
            nextRoomsSnapshot.length ? nextRoomsSnapshot : [...roomsRef.current, newRoom]
          );
          if (history !== null) {
            loadedHistoryRooms.current.add(roomId);
            setMessages((prev) => {
              const existingIds = new Set(prev.map((m) => m.id));
              const newUnique = history.filter((m) => !existingIds.has(m.id));
              return [...prev, ...newUnique].sort((a, b) => a.rawCreatedAt - b.rawCreatedAt);
            });
          }
        }

        setActiveSendRoomId(roomId);
        setActiveFilter(roomId);
        inputRef.current?.focus();
      }
    } catch (err) {
      console.error('Error starting DM:', err);
    } finally {
      setLoadingDmTarget(null);
    }
  };


  // ✅ โหลดข้อมูลเฉพาะหน้า Global และเพื่อนตอน F5
  useEffect(() => {
    if (!accessToken) return;

    let isMounted = true;
    loadedHistoryRooms.current.clear();

    const initializeApp = async () => {
        try {
            loadFriends(); 

            if (isMounted) {
                setRooms([PUBLIC_ROOM]);
                setActiveSendRoomId('public');
                setActiveFilter('public');
            }

            try {
                const resPublic = await fetch('/api/chat/public', { headers: getAuthHeaders() });
                if (resPublic.ok) {
                    const dataPublic = await resPublic.json();
                    if (Array.isArray(dataPublic) && isMounted) {
                        const publicHistory = dataPublic.map((item) => {
                            const { timestamp, rawCreatedAt } = formatTimestamp(item.createdAt);
                            return {
                                id: buildMessageId('public', item),
                                chatRoomId: 'public',
                                roomName: 'Global',
                                roomType: 'PUBLIC',
                                senderUserId: item.userId || 'System',
                                message: item.messageText || '',
                                type: item.type || 'USER_MESSAGE',
                                timestamp,
                                rawCreatedAt,
                            } as UnifiedMessage;
                        });
                        setMessages(publicHistory.sort((a, b) => a.rawCreatedAt - b.rawCreatedAt));
                    }
                }
            } catch (e) { }

        } catch (err) {
            console.error('App initialization failed:', err);
        }
    };

    initializeApp();

    return () => {
        isMounted = false;
    };
  }, [accessToken, getAuthHeaders, loadFriends]);


  useEffect(() => {
    if (rooms.length > 0 && !rooms.some((r) => r.id === activeSendRoomId)) {
      setActiveSendRoomId('public');
      setActiveFilter('public');
    }
  }, [rooms, activeSendRoomId]);

  useEffect(() => {
    if (!socket || !isConnected) return;

    const handleIncomingMessage = (payload: IncomingChatMessagePayload) => {
      const { timestamp, rawCreatedAt } = formatTimestamp(payload.createdAt);
      const targetRoomId = payload.chatRoomId || 'public';
      const roomData = roomsRef.current.find((r) => r.id === targetRoomId);

      const resolvedSenderId = payload.userId || payload.senderUserId || 'System';

      const newMsg: UnifiedMessage = {
        id: buildMessageId(targetRoomId, payload),
        chatRoomId: targetRoomId,
        roomName:
          roomData?.roomName || (targetRoomId === 'public' ? 'Global' : targetRoomId.slice(0, 6)),
        roomType: roomData?.visibilityType || (targetRoomId === 'public' ? 'PUBLIC' : 'DIRECT_MESSAGE'),
        senderUserId: resolvedSenderId,
        senderUserName: resolvedSenderId, // <-- Added string field
        message: payload.messageText || payload.message || '',
        type: payload.type || 'USER_MESSAGE',
        timestamp,
        rawCreatedAt,
      };


        setMessages((prev) => {
        if (prev.some((m) => m.id === newMsg.id)) return prev;
        return [...prev.slice(-250), newMsg];
      });
    };

    socket.on('main:chat:message:to_client', handleIncomingMessage);

    return () => {
      socket.off('main:chat:message:to_client', handleIncomingMessage);
    };
  }, [socket, isConnected]);

  useEffect(() => {
      messages.forEach((msg) => {
        if (msg.senderUserId && msg.senderUserId !== 'System') {
          fetchUserProfileName(msg.senderUserId);
		  fetchUserTagId(msg.senderUserId);

        }
      });
    }, [messages, fetchUserProfileName, fetchUserTagId]);
	

  const displayMessages = useMemo(() => {
    if (activeFilter === 'ALL') return messages;
    return messages.filter((m) => m.chatRoomId === activeFilter);
  }, [messages, activeFilter]);

  useEffect(() => {
    if (autoScroll && chatContainerRef.current) {
      chatContainerRef.current.scrollTop = chatContainerRef.current.scrollHeight;
    }
  }, [displayMessages, autoScroll]);

  const handleSend = (e: FormEvent) => {
    e.preventDefault();
    if (!inputText.trim() || !socket || !isConnected) return;

    const messageText = inputText.trim();
    const targetRoomId = activeSendRoomId;
    const targetRoom = roomsRef.current.find((r) => r.id === targetRoomId);

    socket.emit(
      'main:chat:message:to_server',
      {
        chatRoomId: targetRoomId === 'public' ? null : targetRoomId,
        messageText,
      },
      (payload: IncomingChatMessagePayload) => {
        if (!payload?.createdAt) return;
        const { timestamp, rawCreatedAt } = formatTimestamp(payload.createdAt);
        const resolvedRoomId = payload.chatRoomId || targetRoomId;
        const rawSenderId = payload.userId || 'System';

        const acknowledgedMessage: UnifiedMessage = {
          id: buildMessageId(resolvedRoomId, payload),
          chatRoomId: resolvedRoomId,
          roomName:
            targetRoom?.roomName ||
            (resolvedRoomId === 'public' ? 'Global' : resolvedRoomId.slice(0, 6)),
          roomType: targetRoom?.visibilityType || 'PUBLIC',
          senderUserId: rawSenderId,
          senderUserName: rawSenderId,
          message: payload.messageText || messageText,
          type: payload.type || 'USER_MESSAGE',
          timestamp,
          rawCreatedAt,
        };

        setMessages((previous) =>
          previous.some((item) => item.id === acknowledgedMessage.id)
            ? previous
            : [...previous.slice(-250), acknowledgedMessage]
        );
      }
    );

    setInputText('');
    inputRef.current?.focus();
  };

  const getTextColor = (roomType: string, msgType?: string) => {
    if (msgType === 'SYSTEM_MESSAGE') return 'text-yellow-400';
    switch (roomType) {
      case 'DIRECT_MESSAGE':
        return 'text-fuchsia-400';
      case 'PRIVATE':
        return 'text-cyan-400';
      case 'GUILD':
        return 'text-green-400';
      default:
        return 'text-neutral-200';
    }
  };


  if (pathname === "/game") return null;

  return (
    <aside
      aria-label="Global chat"
	className={`fixed bottom-0 left-0 w-full z-30 sm:bottom-4 sm:left-4 sm:w-[40vw] flex flex-col overflow-hidden rounded-lg border border-[#7E090B] bg-[#B23441] font-sans text-white shadow-2xl transition-[height] sm:w-[40vw] ${
        isOpen ? "h-[70dvh] sm:h-[50vh]" : "h-12"
      }`}
    >
	<div className="flex h-12 w-full shrink-0 flox-row items-center border-b-[1.5px] border-[#1D1D1D] bg-[#7E090B]">
		<button
        type="button"
        aria-expanded={isOpen}
        aria-controls="global-chat-panel"
        onClick={() => setIsOpen((open) => !open)}
        className="flex h-full flex-1 items-center justify-between px-4 border-b-[1.5px] border-[#1D1D1D] bg-[#7E090B] px-4 text-left text-sm font-semibold hover:bg-[#B23441] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#FFD700]"
      >
        <span>Global Chat</span>
        <span aria-hidden="true">{isOpen ? "−" : "+"}</span>
		</button>

			<button 
		type="button"
		className="flex h-full shrink-0 items-center justify-center border-l border-[#1D1D1D] px-3 hover:bg-[#B23441] sm:hidden"
		onClick={() => setIsFriendsOpen((open) => !open)}
		aria-expanded={isFriendsOpen}
	>👥</button>
		</div>
      <div
        id="global-chat-panel"
        aria-hidden={!isOpen}
        hidden={!isOpen}
        className="flex h-full min-h-0 flex-col overflow-hidden bg-[#1D1D1D]"
      >
        {/* ใส่ component chat ตรงนี้ */}
		<div className=" flex h-full min-h-0 flex-col overflow-hidden bg-[#B23441] font-sans">
        {/* แถบด้านบน */}
        <div className="hidden sm:flex flex w-full h-12 bg-[#7E090B] flex items-center shrink-0">
          <div className="h-full flex shrink-0 items-center px-2 sm:px-6 border-r-[3px] border-[#1D1D1D]">
            <Image src="/Brand.svg" alt="Logo" width={40} height={40} />
          </div>

          {/* Tab ด้านบน */}
          <div className="flex-1 h-full w-full flex items-center px-6 gap-3 overflow-x-auto">
            {rooms.map((room) => {
              const isCurrent = activeFilter === room.id;
              const isTarget = activeSendRoomId === room.id;
              const name = room.roomName || room.id.slice(0, 6);

              return (
                <div
                  key={room.id}
                  role="tab"
                  tabIndex={0}
                  onClick={() => {
                    setActiveFilter(room.id);
                    setActiveSendRoomId(room.id);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      setActiveFilter(room.id);
                      setActiveSendRoomId(room.id);
                    }
                  }}
                  className={`${
                    isCurrent ? 'bg-black text-white' : 'bg-[#B23441]/70 text-white/80'
                  } pl-4 pr-2 py-2 rounded-md text-sm flex items-center gap-2 cursor-pointer select-none shrink-0`}
                >
                  <span>
                    [{name}] {isTarget && '*'}
                  </span>

                  {room.id !== 'public' && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setRooms((prev) => prev.filter((r) => r.id !== room.id));
                        if (isCurrent) {
                          setActiveFilter('public');
                          setActiveSendRoomId('public');
                        }
                      }}
                      className="px-1.5 py-0.5 text-neutral-400 hover:text-white hover:bg-neutral-800 rounded text-[11px]"
                      title="Close tab"
                    >
                      ✕
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* พื้นที่ด้านล่าง */}
        <div className="flex h-0 min-h-0 flex-1 overflow-hidden">
          {/* พื้นที่แชทสีดำด้านซ้าย */}
          <div className="flex h-full min-h-0 min-w-0 flex-1 flex-col overflow-hidden bg-[#1D1D1D]">
            {/* ข้อความแชท */}
             <div
              ref={chatContainerRef}
              className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-3 text-xs text-white/80
			  [&::-webkit-scrollbar-thumb]:rounded-full 
			  [&::-webkit-scrollbar-thumb]:bg-[#FFD700] 
			  [&::-webkit-scrollbar-track]:bg-[#111111] 
			  [&::-webkit-scrollbar]:w-2"
            >
              {displayMessages.length === 0 && (
                <div className="text-neutral-600 italic">No messages</div>
              )}

              {displayMessages.map((msg) => {
                const color = getTextColor(msg.roomType, msg.type);
                const senderLabel =
                  userNames[msg.senderUserId] ||
                  (msg.senderUserId === 'System' ? 'System' : msg.senderUserId.slice(0, 8));

                return (
                  <div key={msg.id} className="mb-2 break-words">
                    <span className="text-neutral-500 mr-1">[{msg.timestamp}]</span>
                    <button
                      type="button"
                      onClick={async () => {
						if (msg.senderUserId === 'System') return;
						const tagId = userTagId[msg.senderUserId] ||
						await fetchUserTagId(msg.senderUserId);

						if (tagId)
								router.push(`/profile/${encodeURIComponent(tagId)}`)
                      }}
                      className="text-neutral-400 hover:underline mr-1"
                    >
                      [{userNames[msg.senderUserId]}]
                    </button>
                    <span className="text-neutral-300 mr-1">&lt;{senderLabel}&gt;:</span>
                    <span className={color}>{msg.message}</span>
                  </div>
                );
              })}
            </div>

            {/* กล่องพิมพ์ข้อความด้านล่าง */}
            <form
              onSubmit={handleSend}
            //   className="h-12 w-full px-6 pb-6 pt-2 flex items-center gap-4 shrink-0"
				className="h-auto min-h-12 px-2 py-2 sm:px-6 pb-[env(safe-area-inset-bottom)]"
            >
              {/* ตัวเลือกห้องส่งข้อความ */}
              <select
                value={activeSendRoomId}
                onChange={(e) => {
                  setActiveSendRoomId(e.target.value);
                  setActiveFilter(e.target.value);
                }}
                className="bg-[#111111] text-white/80 text-sm px-4 py-3 rounded-lg border border-white/10 outline-none"
              >
                {rooms.map((room) => (
                  <option key={room.id} value={room.id}>
                    {room.roomName || room.id.slice(0, 6)}
                  </option>
                ))}
              </select>

              {/* ช่อง Input */}
              <div className="flex-1 min-w-0 bg-[#111111] rounded-lg flex items-center px-4 py-3 border border-white/10 gap-2">
                <input
                  ref={inputRef}
                  type="text"
                  value={inputText}
                  onChange={(e) => setInputText(e.target.value)}
                  placeholder={isConnected ? 'Type a message...' : 'Connecting to chat...'}
                  disabled={!isConnected}
                  className="bg-transparent flex-1 outline-none text-white/70 text-sm placeholder:text-white/30"
                />
                <button
                  type="submit"
                  disabled={!inputText.trim() || rooms.length === 0 || !isConnected}
                  className="bg-neutral-800 hover:bg-neutral-700 border border-neutral-600 px-3 py-1 rounded text-neutral-200 text-xs disabled:opacity-40"
                >
                  Send
                </button>
              {/* ปุ่มอีโมจิ + กล่อง Popover ตอน Hover */}
                              <div className="relative group flex items-center">
                                <button
                                  type="button"
                                  disabled={!isConnected}
                                  // className="text-white/50 hover:text-white cursor-pointer select-none transition-transform group-hover:scale-110 disabled:opacity-40"
                                  title="Emoji"
                                >
                                  😊
                                </button>

                                {/* กล่องลอยด้านบน (ใช้ pb-3 เป็นสะพานเชื่อม เพื่อไม่ให้เมาส์หลุด hover ตอนเลื่อนขึ้น) */}
                                <div className="hidden group-hover:block absolute bottom-full right-0 pb-3 z-50">
                                  <div className="bg-[#1D1D1D] border border-white/15 rounded-lg p-2 shadow-xl grid grid-cols-4 gap-1 w-[164px]">
                                    {EMOJI_LIST.map((emoji) => (
                                      <button
                                        key={emoji}
                                        type="button"
                                        onClick={() => handleEmojiClick(emoji)}
                                        className="w-9 h-9 flex items-center justify-center rounded-md hover:bg-white/10 text-lg transition-transform hover:scale-125 cursor-pointer"
                                      >
                                        {emoji}
                                      </button>
                                    ))}
                                  </div>
                                </div>
                              </div>
              </div>
            </form>
          </div>

          {/* พื้นที่ Sidebar สีแดงด้านขวา */}
          {/* <div className="w-[140px] sm:w-[170px] h-full bg-[#B23441] flex flex-col shrink-0 overflow-y-auto"> */}
			{/* <div className="hidden sm:flex sm:w-[170px] h-full bg-[#B23441] flex flex-col shrink-0 overflow-y-auto"> */}
			<div className={`
    absolute right-0 top-12 z-30 h-[calc(100%-3rem)] w-[220px]
    bg-[#B23441] overflow-y-auto sm:relative sm:top-0 sm:flex sm:h-full sm:w-[170px]
    ${isFriendsOpen ? "flex" : "hidden"}
  `}>

            {/* โซนล่าง: Friends */}
            <div className="flex-1 w-full flex flex-col mt-4">
              <div className="flex justify-between items-center px-4 py-2 border-b-[1.5px] border-[#7E090B] text-white font-semibold tracking-wider">
                <span>FRIENDS</span>
				{/* <span className="text-white/70">👥</span> */}
              </div>

              {/* รายชื่อเพื่อน */}
              <div className="p-3 flex flex-col gap-2 mt-2">
                {friends.length === 0 && (
                  <div className="text-yellow-300 p-1 text-[11px]">No friends found</div>
                )}

                {friends.map((friend, idx) => {
                  const friendUserId = resolveFriendUserId(friend);
                  const friendName = resolveFriendName(friend);
                  const isResolving = loadingDmTarget === friendUserId;
                  const initials = friendName.slice(0, 2).toUpperCase();

                  return (
                    <button
                      key={friend.id || friendUserId || idx}
                      type="button"
                      disabled={isResolving || !friendUserId}
                      className="w-full flex items-center gap-3 hover:bg-black/20 text-white disabled:opacity-50 p-1.5 rounded-md text-left transition-colors"
                      title={`Click to DM ${friendName}`}
                      onClick={() => handleDirectMessageUser(friend)}
                    >
                      <div className="w-8 h-8 rounded-full bg-[#123928] flex items-center justify-center text-white text-[10px] font-bold shrink-0">
                        {initials}
                      </div>
                      <span className="truncate text-xs font-medium">{friendName}</span>
                      {isResolving && (
                        <span className="text-[10px] text-yellow-300 ml-auto">...</span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>
      </div>
    </aside>
  );
}
