"use client";

import { useCallback, useEffect, useState } from "react";
import { notificationsApi } from "@/services/api";
import type { NotificationRecord } from "@/types/domain";

export function useNotifications(enabled = true) {
  const [notifications, setNotifications] = useState<NotificationRecord[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(false);

  const refresh = useCallback(async () => {
    if (!enabled) return;
    setLoading(true);
    try {
      const res = await notificationsApi.list();
      setNotifications(res.notifications);
      setUnreadCount(res.unreadCount);
    } catch {
      // silently ignore if logged out
    } finally {
      setLoading(false);
    }
  }, [enabled]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const markAllRead = useCallback(async () => {
    await notificationsApi.markRead({ markAllRead: true });
    await refresh();
  }, [refresh]);

  const markOneRead = useCallback(
    async (notificationId: string) => {
      await notificationsApi.markRead({ notificationId });
      await refresh();
    },
    [refresh]
  );

  return { notifications, unreadCount, loading, refresh, markAllRead, markOneRead };
}
