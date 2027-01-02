import apiClient from './client';

export interface Notification {
  id: number;
  notification_type: string;
  title: string;
  message: string;
  is_read: boolean;
  created_at: string;
}

export interface NotificationPage {
  results: Notification[];
  next: string | null;
}

export const notificationsApi = {
  getPage: async (page: number): Promise<NotificationPage> => {
    const { data } = await apiClient.get('/notifications/', { params: { page } });
    return Array.isArray(data) ? { results: data, next: null } : data;
  },

  markAsRead: async (id: number): Promise<void> => {
    await apiClient.post(`/notifications/${id}/read/`);
  },

  markAllAsRead: async (): Promise<void> => {
    await apiClient.post('/notifications/mark-all-read/');
  },

  delete: async (id: number): Promise<void> => {
    await apiClient.delete(`/notifications/${id}/`);
  },
};
