import { api } from './api';
import { ApiResponse } from '../types';

export interface NotificationItem {
  id: number;
  title: string;
  content: string;
  type: string;
  referenceId?: number;
  isRead: boolean;
  createdAt: string;
}

export const notificationService = {
  getMyNotifications: async () => {
    const res = await api.get<ApiResponse<NotificationItem[]>>('/api/notifications');
    return res.data.data || [];
  },

  countUnread: async () => {
    const res = await api.get<ApiResponse<number>>('/api/notifications/unread/count');
    return res.data.data || 0;
  },

  markAsRead: async (id: number) => {
    const res = await api.put<ApiResponse<NotificationItem>>(`/api/notifications/${id}/read`);
    return res.data.data;
  },

  markAllAsRead: async () => {
    const res = await api.put<ApiResponse<void>>('/api/notifications/read-all');
    return res.data;
  },

  deleteNotification: async (id: number) => {
    const res = await api.delete<ApiResponse<void>>(`/api/notifications/${id}`);
    return res.data;
  },
};
