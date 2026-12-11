import { api } from './api';

export interface AddressOption {
  id: number;
  name: string;
  code?: string;
}

export const addressService = {
  getProvinces: async (): Promise<AddressOption[]> => {
    const res = await api.get<AddressOption[]>('/api/provinces');
    return Array.isArray(res.data) ? res.data : [];
  },

  getDistricts: async (provinceId: number): Promise<AddressOption[]> => {
    const res = await api.get<AddressOption[]>(`/api/provinces/${provinceId}/districts`);
    return Array.isArray(res.data) ? res.data : [];
  },

  getWards: async (districtId: number): Promise<AddressOption[]> => {
    const res = await api.get<AddressOption[]>(`/api/districts/${districtId}/wards`);
    return Array.isArray(res.data) ? res.data : [];
  },
};
