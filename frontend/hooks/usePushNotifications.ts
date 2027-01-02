/**
 * React Hook for Push Notifications
 * 
 * Provides a convenient way to manage push notifications in React components
 */

import { useState, useEffect, useCallback } from 'react';
import { getFirebaseMessaging } from '../services/firebase/config';
import { ensureAccessToken } from '../services/api/client';
import {
  subscribeToPushNotifications,
  getNotificationPermission,
  setupForegroundMessageHandler,
  sendTokenToServer,
  isPushNotificationSupported,
} from '../services/firebase/notifications';

interface UsePushNotificationsReturn {
  // State
  permission: NotificationPermission;
  isSupported: boolean;
  isLoading: boolean;
  error: string | null;
  token: string | null;
  
  // Actions
  subscribe: () => Promise<void>;
}

export const usePushNotifications = (
  onMessageReceived?: (payload: any) => void
): UsePushNotificationsReturn => {
  const [permission, setPermission] = useState<NotificationPermission>(
    getNotificationPermission()
  );
  const [isSupported, setIsSupported] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [token, setToken] = useState<string | null>(null);

  // Check if push notifications are supported
  useEffect(() => {
    setIsSupported(isPushNotificationSupported());
  }, []);

  // Setup foreground message handler
  useEffect(() => {
    const setupHandler = async () => {
      if (permission === 'granted' && onMessageReceived) {
        const messaging = await getFirebaseMessaging();
        if (messaging) {
          setupForegroundMessageHandler(messaging, onMessageReceived);
        }
      }
    };

    setupHandler();
  }, [permission, onMessageReceived]);

  const subscribe = useCallback(async () => {
    if (!isSupported) {
      setError('This browser cannot show alerts.');
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const result = await subscribeToPushNotifications();
      setPermission(result.permission);

      if (!result.success || !result.token) {
        if (result.permission !== 'denied') setError('Alerts could not be turned on. Please try again.');
        return;
      }

      const accessToken = await ensureAccessToken();
      if (accessToken && (await sendTokenToServer(result.token, accessToken))) {
        setToken(result.token);
      } else {
        setError('Alerts could not be turned on. Please try again.');
      }
    } catch (err) {
      console.error('[usePushNotifications] Error:', err);
      setError('Alerts could not be turned on. Please try again.');
    } finally {
      setIsLoading(false);
    }
  }, [isSupported]);

  return {
    permission,
    isSupported,
    isLoading,
    error,
    token,
    subscribe,
  };
};
