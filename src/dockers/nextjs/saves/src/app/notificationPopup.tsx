'use client';

import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { useMainSocket } from './(protected)/_context/useMainSocket';
import { NotificationEvent } from '../websocket-events/main/notification/notification-events';

type AchievementNotification = NotificationEvent.achievement.to_client.payload;

export default function NotificationPopup() {
  const { socket } = useMainSocket();
  const pathname = usePathname();
  const [notifications, setNotifications] = useState<AchievementNotification[]>([]);
  const notification = notifications[0] ?? null;
  const shouldShowNotification = notification !== null && pathname !== '/game';

  useEffect(() => {
    if (!socket) return;

    const handleAchievement = (payload: AchievementNotification) => {
      setNotifications((current) => [...current, payload]);
    };

    socket.on(NotificationEvent.achievement.to_client.event_name, handleAchievement);
    return () => {
      socket.off(NotificationEvent.achievement.to_client.event_name, handleAchievement);
    };
  }, [socket]);

  useEffect(() => {
    if (!shouldShowNotification) return;
    const timeout = setTimeout(() => {
      setNotifications((current) => current.slice(1));
    }, 8000);
    return () => clearTimeout(timeout);
  }, [notification, shouldShowNotification]);

  if (!shouldShowNotification || !notification) return null;

  const imageUrl = notification.imageUrl ?? notification.optionalData.trophy?.imageUrl;
  const dismissNotification = () => {
    setNotifications((current) => current.slice(1));
  };

  return (
    <div
      className="fixed inset-0 z-5000 flex items-center justify-center backdrop-filter backdrop-brightness-75 backdrop-blur-md"
      onClick={dismissNotification}
    >
      <section
        aria-labelledby="achievement-notification-title"
        aria-modal="true"
        className="relative mx-4 flex w-full max-w-md flex-col items-center gap-4 rounded-2xl border border-yellow-300/50 bg-slate-950 px-8 py-10 text-center text-white shadow-2xl"
        onClick={(event) => event.stopPropagation()}
        role="dialog"
      >
        <button
          aria-label="Close achievement notification"
          className="absolute right-4 top-3 text-2xl text-white/70 hover:text-white"
          onClick={dismissNotification}
          type="button"
        >
          &times;
        </button>
        {imageUrl && (
          <img
            alt=""
            className="h-20 w-20 object-contain"
            src={imageUrl}
          />
        )}
        <p className="text-sm font-semibold uppercase tracking-[0.2em] text-yellow-300">
          Achievement unlocked
        </p>
        <h2 className="text-2xl font-bold" id="achievement-notification-title">
          {notification.optionalData.name}
        </h2>
        <p className="text-white/75">
          {notification.optionalData.condition ?? notification.description}
        </p>
      </section>
    </div>
  );
}
