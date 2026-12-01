import { api } from './api';
import { ApiResponse, PageResponse, Report } from '../types';

export interface CreateReportData {
  roomId?: number;
  reportedUserId?: number;
  reason: 'SCAM' | 'WRONG_PRICE' | 'WRONG_INFORMATION' | 'SPAM' | 'OTHER';
  description: string;
  evidenceImages?: string[];
  evidenceMessages?: string;
}

export interface ProcessReportData {
  status: 'PENDING' | 'REVIEWING' | 'APPROVED' | 'REJECTED' | 'RESOLVED';
  action: string;
  adminNote?: string;
  lockAccount: boolean;
  publishWarning: boolean;
  warningTitle?: string;
}

export const reportService = {
  createReport: async (data: CreateReportData) => {
    const res = await api.post<ApiResponse<Report>>('/api/reports', data);
    return res.data.data;
  },

  getMyReports: async () => {
    const res = await api.get<ApiResponse<Report[]>>('/api/reports/my');
    return res.data.data;
  },

  getAllReports: async (status?: string, page = 0, size = 20) => {
    const params: Record<string, any> = { page, size };
    if (status && status !== 'ALL') params.status = status;
    const res = await api.get<ApiResponse<PageResponse<Report>>>('/api/admin/reports', { params });
    return res.data.data;
  },

  processReport: async (id: number, data: ProcessReportData) => {
    const res = await api.put<ApiResponse<Report>>(`/api/admin/reports/${id}/process`, data);
    return res.data.data;
  },
};
