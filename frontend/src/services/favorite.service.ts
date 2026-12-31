import { api } from './api';
import { ApiResponse } from '../types';

export interface FavoriteItem {
  favoriteAt: string;
  roomId: number;
  title: string;
  price: number;
  area: number;
  roomType: string;
  address: string;
  thumbnail?: string;
  ownerId: number;
  ownerName: string;
  featured: boolean;
  verified: boolean;
  viewCount: number;
  createdAt: string;
}

export const favoriteService = {
  getMyFavorites: async () => {
    const res = await api.get<ApiResponse<FavoriteItem[]>>('/api/favorites');
    return res.data.data || [];
  },

  addFavorite: async (roomId: number) => {
    const res = await api.post<ApiResponse<void>>(`/api/favorites/${roomId}`);
    return res.data;
  },

  removeFavorite: async (roomId: number) => {
    const res = await api.delete<ApiResponse<void>>(`/api/favorites/${roomId}`);
    return res.data;
  },

  isFavorite: async (roomId: number) => {
    const res = await api.get<ApiResponse<boolean>>(`/api/favorites/${roomId}/exists`);
    return Boolean(res.data.data);
  },
};
