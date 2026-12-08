import { api } from './api';
import { ApiResponse, User } from '../types';

export interface UpdateProfileData {
  fullName: string;
  phone?: string;
  zaloPhone?: string;
  avatar?: string;
}

export interface ChangePasswordData {
  oldPassword: string;
  newPassword: string;
  confirmPassword: string;
}

export const userService = {
  getProfile: async () => {
    const res = await api.get<ApiResponse<User>>('/api/users/me');
    return res.data.data;
  },

  updateProfile: async (data: UpdateProfileData) => {
    const res = await api.put<ApiResponse<User>>('/api/users/profile', data);
    return res.data.data;
  },

  changePassword: async (data: ChangePasswordData) => {
    const res = await api.put<ApiResponse<void>>('/api/users/change-password', data);
    return res.data;
  },

  getAdminUsers: async (role?: string, keyword?: string) => {
    const params: Record<string, string> = {};
    if (role && role !== 'ALL') params.role = role;
    if (keyword) params.keyword = keyword;
    const res = await api.get<ApiResponse<User[]>>('/api/admin/users', { params });
    return res.data.data;
  },

  updateUserStatus: async (id: number, status: 'ACTIVE' | 'BLOCKED') => {
    const res = await api.put<ApiResponse<User>>(`/api/admin/users/${id}/status`, null, {
      params: { status },
    });
    return res.data.data;
  },

  adjustUserReputation: async (id: number, delta: number, reason?: string) => {
    const params: Record<string, string | number> = { delta };
    if (reason && reason.trim()) {
      params.reason = reason.trim();
    }
    const res = await api.put<ApiResponse<User>>(`/api/admin/users/${id}/reputation`, null, {
      params,
    });
    return res.data.data;
  },
};
