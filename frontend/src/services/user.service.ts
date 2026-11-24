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
};
