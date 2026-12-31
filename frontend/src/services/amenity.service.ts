import { api } from './api';
import { ApiResponse } from '../types';

export interface AmenityItem {
  id: number;
  name: string;
  icon?: string;
}

export const amenityService = {
  getAll: async () => {
    const res = await api.get<ApiResponse<AmenityItem[]>>('/api/amenities');
    return res.data.data || [];
  },
};
