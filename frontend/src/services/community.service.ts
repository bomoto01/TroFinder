import { api } from './api';
import { ApiResponse, CommunityPost } from '../types';

export interface CreateCommunityPostData {
  postType?: 'ROOMMATE' | 'SCAM_ALERT';
  title: string;
  content: string;
  budget?: number;
  areaLocation?: string;
  preferredGender?: string;
  contactPhone?: string;
  imageUrls?: string[];
  evidenceMessages?: string;
}

export const communityService = {
  getPosts: async (type?: 'ROOMMATE' | 'SCAM_ALERT' | '', keyword?: string) => {
    const params: Record<string, string> = {};
    if (type) params.type = type;
    if (keyword) params.keyword = keyword;
    const res = await api.get<ApiResponse<CommunityPost[]>>('/api/community-posts', { params });
    return res.data.data;
  },

  getAdminPosts: async () => {
    const res = await api.get<ApiResponse<CommunityPost[]>>('/api/admin/community-posts');
    return res.data.data;
  },

  createPost: async (data: CreateCommunityPostData) => {
    const res = await api.post<ApiResponse<CommunityPost>>('/api/community-posts', data);
    return res.data.data;
  },

  updateStatus: async (id: number, status: 'ACTIVE' | 'CLOSED' | 'HIDDEN') => {
    const res = await api.put<ApiResponse<CommunityPost>>(`/api/community-posts/${id}/status`, null, {
      params: { status },
    });
    return res.data.data;
  },

  deletePost: async (id: number) => {
    const res = await api.delete<ApiResponse<void>>(`/api/community-posts/${id}`);
    return res.data;
  },

  uploadImages: async (files: File[], folder: string = 'community') => {
    const formData = new FormData();
    files.forEach((file) => formData.append('files', file));
    const res = await api.post<ApiResponse<string[]>>(`/api/uploads/images?folder=${folder}`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return res.data.data;
  },
};
