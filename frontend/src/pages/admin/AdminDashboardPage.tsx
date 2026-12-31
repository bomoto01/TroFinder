import React, { useState, useEffect } from 'react';
import { dashboardService } from '../../services/dashboard.service';
import { reportService } from '../../services/report.service';
import { communityService } from '../../services/community.service';
import { userService } from '../../services/user.service';
import { roomService } from '../../services/room.service';
import { AdminDashboard, Report, CommunityPost, User, RoomSummary } from '../../types';
import {
  Users,
  Home,
  ShieldAlert,
  CheckCircle2,
  Clock,
  Loader2,
  XCircle,
  MessageSquareWarning,
  ShieldBan,
  Megaphone,
  Trash2,
  ExternalLink,
  X,
  Search,
  Star,
  Lock,
  Unlock,
} from 'lucide-react';
import { Link } from 'react-router-dom';

const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080';

export const AdminDashboardPage: React.FC = () => {
  const [data, setData] = useState<AdminDashboard | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'reports' | 'rooms' | 'users' | 'community'>('reports');

  // Rooms approval state
  const [adminRooms, setAdminRooms] = useState<RoomSummary[]>([]);
  const [roomApprovalFilter, setRoomApprovalFilter] = useState<'ALL' | 'PENDING' | 'APPROVED' | 'REJECTED'>('PENDING');
  const [isLoadingRooms, setIsLoadingRooms] = useState(false);

  // Users state
  const [usersList, setUsersList] = useState<User[]>([]);
  const [userRoleFilter, setUserRoleFilter] = useState<'ALL' | 'LANDLORD' | 'TENANT'>('ALL');
  const [userKeyword, setUserKeyword] = useState('');
  const [isLoadingUsers, setIsLoadingUsers] = useState(false);

  // Reputation adjustment modal state
  const [reputationTarget, setReputationTarget] = useState<User | null>(null);
  const [reputationDelta, setReputationDelta] = useState<number>(-10);
  const [reputationReason, setReputationReason] = useState('');
  const [isAdjustingReputation, setIsAdjustingReputation] = useState(false);

  // Reports state
  const [reports, setReports] = useState<Report[]>([]);
  const [reportFilter, setReportFilter] = useState<string>('ALL');
  const [isLoadingReports, setIsLoadingReports] = useState(false);

  // Process modal state
  const [selectedReport, setSelectedReport] = useState<Report | null>(null);
  const [lockAccount, setLockAccount] = useState(true);
  const [publishWarning, setPublishWarning] = useState(true);
  const [warningTitle, setWarningTitle] = useState('');
  const [adminNote, setAdminNote] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);

  // Community posts state
  const [communityPosts, setCommunityPosts] = useState<CommunityPost[]>([]);
  const [isLoadingPosts, setIsLoadingPosts] = useState(false);

  // Image preview
  const [previewImage, setPreviewImage] = useState<string | null>(null);

  useEffect(() => {
    loadDashboard();
    loadReports('ALL');
    loadAdminRooms('PENDING');
    loadUsers('ALL', '');
    loadCommunityPosts();
  }, []);

  const loadDashboard = async () => {
    try {
      const res = await dashboardService.getAdminDashboard();
      setData(res);
    } catch (err) {
      console.error('Failed to load admin dashboard:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const loadReports = async (status = reportFilter) => {
    setIsLoadingReports(true);
    try {
      const res = await reportService.getAllReports(status, 0, 50);
      setReports(res?.content || []);
    } catch (err) {
      console.error('Failed to load reports:', err);
    } finally {
      setIsLoadingReports(false);
    }
  };

  const loadAdminRooms = async (status = roomApprovalFilter) => {
    setIsLoadingRooms(true);
    try {
      const res = await roomService.getAdminRooms(status, 0, 50);
      setAdminRooms(res?.content || []);
    } catch (err) {
      console.error('Failed to load admin rooms:', err);
    } finally {
      setIsLoadingRooms(false);
    }
  };

  const handleApproveRoom = async (room: RoomSummary, status: 'APPROVED' | 'REJECTED') => {
    if (status === 'REJECTED') {
      const reason = window.prompt(
        `Nhập lý do TỪ CHỐI tin phòng "${room.title}" (sẽ gửi thông báo tới chủ trọ):`,
        'Thông tin hoặc hình ảnh phòng chưa rõ ràng, vui lòng cập nhật lại.'
      );
      if (reason === null) return;
      try {
        const updated = await roomService.approveRoom(room.id, 'REJECTED', reason);
        setAdminRooms((prev) => {
          if (roomApprovalFilter !== 'ALL' && updated.approvalStatus !== roomApprovalFilter) {
            return prev.filter((r) => r.id !== room.id);
          }
          return prev.map((r) => (r.id === room.id ? updated : r));
        });
        loadDashboard();
      } catch (err: any) {
        alert(err.response?.data?.message || 'Không thể cập nhật trạng thái duyệt phòng.');
      }
      return;
    }

    if (!window.confirm(`Bạn muốn DUYỆT tin phòng "${room.title}"?`)) return;
    try {
      const updated = await roomService.approveRoom(room.id, status);
      setAdminRooms((prev) => {
        if (roomApprovalFilter !== 'ALL' && updated.approvalStatus !== roomApprovalFilter) {
          return prev.filter((r) => r.id !== room.id);
        }
        return prev.map((r) => (r.id === room.id ? updated : r));
      });
      loadDashboard();
    } catch (err: any) {
      alert(err.response?.data?.message || 'Không thể cập nhật trạng thái duyệt phòng.');
    }
  };

  const loadCommunityPosts = async () => {
    setIsLoadingPosts(true);
    try {
      const res = await communityService.getAdminPosts();
      setCommunityPosts(res || []);
    } catch (err) {
      console.error('Failed to load community posts:', err);
    } finally {
      setIsLoadingPosts(false);
    }
  };

  const loadUsers = async (role = userRoleFilter, kw = userKeyword) => {
    setIsLoadingUsers(true);
    try {
      const res = await userService.getAdminUsers(role, kw);
      setUsersList(res || []);
    } catch (err) {
      console.error('Failed to load users:', err);
    } finally {
      setIsLoadingUsers(false);
    }
  };

  const handleToggleUserStatus = async (user: User) => {
    const isBlocked = user.status === 'BLOCKED';
    const nextStatus = isBlocked ? 'ACTIVE' : 'BLOCKED';
    const confirmMsg = isBlocked
      ? `Bạn muốn MỞ KHÓA tài khoản "${user.fullName}"?`
      : `Bạn muốn KHÓA tài khoản "${user.fullName}"? Toàn bộ phòng trọ của người này cũng sẽ bị ẩn.`;
    if (!window.confirm(confirmMsg)) return;

    try {
      const updated = await userService.updateUserStatus(user.id, nextStatus);
      setUsersList((prev) => prev.map((u) => (u.id === user.id ? updated : u)));
      loadDashboard();
    } catch (err: any) {
      alert(err.response?.data?.message || 'Không thể cập nhật trạng thái tài khoản.');
    }
  };

  const openReputationModal = (user: User) => {
    setReputationTarget(user);
    setReputationDelta(-10);
    setReputationReason('');
  };

  const handleAdjustReputation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reputationTarget) return;
    if (!reputationDelta || reputationDelta === 0) {
      alert('Số điểm điều chỉnh phải khác 0.');
      return;
    }

    setIsAdjustingReputation(true);
    try {
      const updated = await userService.adjustUserReputation(
        reputationTarget.id,
        reputationDelta,
        reputationReason
      );
      setUsersList((prev) => prev.map((u) => (u.id === reputationTarget.id ? updated : u)));
      setReputationTarget(null);
    } catch (err: any) {
      alert(err.response?.data?.message || 'Không thể điều chỉnh điểm uy tín.');
    } finally {
      setIsAdjustingReputation(false);
    }
  };

  const openProcessModal = (report: Report) => {
    setSelectedReport(report);
    setLockAccount(true);
    setPublishWarning(true);
    setWarningTitle(
      report.reportedUserName
        ? `Cảnh giác chủ trọ vi phạm: ${report.reportedUserName}`
        : 'Cảnh giác hành vi lừa đảo cho thuê trọ'
    );
    setAdminNote('');
  };

  const handleApproveReport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedReport) return;

    setIsProcessing(true);
    try {
      const actionParts = ['APPROVE_REPORT'];
      if (lockAccount) actionParts.push('LOCK_ACCOUNT');
      if (publishWarning) actionParts.push('PUBLISH_WARNING');

      await reportService.processReport(selectedReport.id, {
        status: 'APPROVED',
        action: actionParts.join(' + '),
        adminNote: adminNote.trim() || 'Đã xác minh vi phạm từ bằng chứng người dùng cung cấp.',
        lockAccount,
        publishWarning,
        warningTitle: warningTitle.trim() || undefined,
      });

      setSelectedReport(null);
      await Promise.all([loadDashboard(), loadReports(reportFilter), loadCommunityPosts()]);
      alert('Đã duyệt báo cáo, xử lý tài khoản và cập nhật cảnh báo thành công!');
    } catch (err: any) {
      alert(err.response?.data?.message || 'Không thể xử lý báo cáo.');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleRejectReport = async (report: Report) => {
    const note = window.prompt('Nhập lý do từ chối báo cáo (tuỳ chọn):') ?? '';
    try {
      await reportService.processReport(report.id, {
        status: 'REJECTED',
        action: 'REJECT_REPORT',
        adminNote: note || 'Bằng chứng chưa đủ cơ sở kết luận vi phạm.',
        lockAccount: false,
        publishWarning: false,
      });
      await Promise.all([loadDashboard(), loadReports(reportFilter)]);
    } catch (err) {
      alert('Không thể từ chối báo cáo.');
    }
  };

  const handleDeleteCommunityPost = async (id: number) => {
    if (!window.confirm('Bạn có chắc muốn xóa bài đăng này khỏi cộng đồng?')) return;
    try {
      await communityService.deletePost(id);
      setCommunityPosts((prev) => prev.filter((p) => p.id !== id));
    } catch (err) {
      alert('Không thể xóa bài đăng.');
    }
  };

  const getReasonLabel = (reason: string) => {
    switch (reason) {
      case 'SCAM':
        return 'Lừa đảo / Chiếm đoạt cọc';
      case 'WRONG_PRICE':
        return 'Sai giá / Phụ phí mập mờ';
      case 'WRONG_INFORMATION':
        return 'Thông tin sai sự thật';
      case 'SPAM':
        return 'Spam / Quấy rối';
      default:
        return 'Vi phạm khác';
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'APPROVED':
      case 'RESOLVED':
        return (
          <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-700">
            Đã duyệt xử lý
          </span>
        );
      case 'REJECTED':
        return (
          <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-slate-100 text-slate-600">
            Đã từ chối
          </span>
        );
      default:
        return (
          <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-100 text-amber-700">
            Chờ duyệt
          </span>
        );
    }
  };

  if (isLoading) {
    return (
      <div className="flex justify-center items-center py-20">
        <Loader2 className="w-8 h-8 animate-spin text-purple-600" />
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Bảng điều khiển Quản trị viên (Admin)</h1>
        <p className="text-xs text-slate-500 mt-1">
          Giám sát hệ thống, duyệt báo cáo vi phạm chủ trọ, khóa tài khoản & đăng cảnh báo cộng đồng
        </p>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <button
          type="button"
          onClick={() => setActiveTab('users')}
          className="text-left p-5 rounded-2xl bg-white border border-slate-200/80 hover:border-blue-300 shadow-xs transition-all"
        >
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-medium text-slate-500">Người dùng</span>
            <Users className="w-4 h-4 text-blue-600" />
          </div>
          <span className="text-2xl font-bold text-slate-900">{data?.totalUsers || 0}</span>
          <div className="mt-2 text-[11px] text-slate-400">
            {data?.totalLandlords || 0} chủ trọ • {data?.totalTenants || 0} người thuê
          </div>
        </button>

        <div className="p-5 rounded-2xl bg-white border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-medium text-slate-500">Tổng phòng</span>
            <Home className="w-4 h-4 text-indigo-600" />
          </div>
          <span className="text-2xl font-bold text-slate-900">{data?.totalRooms || 0}</span>
          <p className="mt-2 text-[11px] text-emerald-600 font-semibold">{data?.approvedRooms || 0} đã duyệt</p>
        </div>

        <button
          type="button"
          onClick={() => {
            setActiveTab('rooms');
            setRoomApprovalFilter('PENDING');
            loadAdminRooms('PENDING');
          }}
          className="text-left p-5 rounded-2xl bg-white border border-slate-200/80 hover:border-amber-300 shadow-xs transition-all"
        >
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-medium text-slate-500">Phòng chờ duyệt</span>
            <Clock className="w-4 h-4 text-amber-500" />
          </div>
          <span className="text-2xl font-bold text-slate-900">{data?.pendingRooms || 0}</span>
          <p className="mt-2 text-[11px] text-amber-600 font-semibold">Bấm để duyệt ngay</p>
        </button>

        <div className="p-5 rounded-2xl bg-white border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-medium text-slate-500">Báo cáo vi phạm</span>
            <ShieldAlert className="w-4 h-4 text-red-500" />
          </div>
          <span className="text-2xl font-bold text-slate-900">{data?.totalReports || 0}</span>
          <p className="mt-2 text-[11px] text-red-600 font-semibold">{data?.pendingReports || 0} chưa xử lý</p>
        </div>
      </div>

      {/* Main Management Tabs */}
      <div className="flex border-b border-slate-200 gap-6 overflow-x-auto">
        <button
          onClick={() => setActiveTab('reports')}
          className={`pb-3 text-sm font-semibold relative transition-colors flex items-center gap-2 whitespace-nowrap ${
            activeTab === 'reports' ? 'text-purple-700' : 'text-slate-500 hover:text-slate-900'
          }`}
        >
          <ShieldAlert className="w-4 h-4" />
          Duyệt báo cáo chủ trọ ({reports.length})
          {(data?.pendingReports || 0) > 0 && (
            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-red-100 text-red-700">
              {data?.pendingReports} chờ duyệt
            </span>
          )}
          {activeTab === 'reports' && (
            <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-purple-600 rounded-full" />
          )}
        </button>

        <button
          onClick={() => setActiveTab('rooms')}
          className={`pb-3 text-sm font-semibold relative transition-colors flex items-center gap-2 whitespace-nowrap ${
            activeTab === 'rooms' ? 'text-purple-700' : 'text-slate-500 hover:text-slate-900'
          }`}
        >
          <Home className="w-4 h-4" />
          Duyệt tin phòng ({adminRooms.length})
          {(data?.pendingRooms || 0) > 0 && (
            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-700">
              {data?.pendingRooms} chờ duyệt
            </span>
          )}
          {activeTab === 'rooms' && (
            <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-purple-600 rounded-full" />
          )}
        </button>

        <button
          onClick={() => setActiveTab('users')}
          className={`pb-3 text-sm font-semibold relative transition-colors flex items-center gap-2 whitespace-nowrap ${
            activeTab === 'users' ? 'text-purple-700' : 'text-slate-500 hover:text-slate-900'
          }`}
        >
          <Users className="w-4 h-4" />
          Chủ trọ & Người thuê ({usersList.length})
          {activeTab === 'users' && (
            <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-purple-600 rounded-full" />
          )}
        </button>

        <button
          onClick={() => setActiveTab('community')}
          className={`pb-3 text-sm font-semibold relative transition-colors flex items-center gap-2 whitespace-nowrap ${
            activeTab === 'community' ? 'text-purple-700' : 'text-slate-500 hover:text-slate-900'
          }`}
        >
          <Megaphone className="w-4 h-4" />
          Bài đăng Ở ghép & Cảnh giác ({communityPosts.length})
          {activeTab === 'community' && (
            <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-purple-600 rounded-full" />
          )}
        </button>
      </div>

      {/* Tab 1: Reports */}
      {activeTab === 'reports' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            {['ALL', 'PENDING', 'APPROVED', 'REJECTED'].map((st) => (
              <button
                key={st}
                onClick={() => {
                  setReportFilter(st);
                  loadReports(st);
                }}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-colors ${
                  reportFilter === st
                    ? 'bg-slate-900 text-white'
                    : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}
              >
                {st === 'ALL'
                  ? 'Tất cả'
                  : st === 'PENDING'
                  ? 'Chờ duyệt'
                  : st === 'APPROVED'
                  ? 'Đã duyệt'
                  : 'Đã từ chối'}
              </button>
            ))}
          </div>

          {isLoadingReports ? (
            <div className="flex justify-center py-12">
              <Loader2 className="w-6 h-6 animate-spin text-purple-600" />
            </div>
          ) : reports.length === 0 ? (
            <div className="bg-white rounded-3xl border border-slate-200 p-12 text-center text-xs text-slate-500">
              Không có báo cáo vi phạm nào trong mục này.
            </div>
          ) : (
            <div className="space-y-4">
              {reports.map((report) => (
                <div
                  key={report.id}
                  className="bg-white rounded-3xl border border-slate-200/80 p-6 shadow-xs space-y-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-bold px-2.5 py-0.5 rounded-lg bg-red-50 text-red-700 border border-red-200">
                          {getReasonLabel(report.reason)}
                        </span>
                        {getStatusBadge(report.status)}
                        {report.reportedUserStatus === 'BLOCKED' && (
                          <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-slate-900 text-white flex items-center gap-1">
                            <ShieldBan className="w-3 h-3 text-red-400" /> Tài khoản đã bị khóa
                          </span>
                        )}
                      </div>

                      <h3 className="font-bold text-sm text-slate-900 pt-1">
                        Chủ trọ bị báo cáo: {report.reportedUserName || 'Chưa rõ'}{' '}
                        {report.reportedUserPhone && (
                          <span className="text-slate-500 font-normal">({report.reportedUserPhone})</span>
                        )}
                      </h3>

                      <p className="text-xs text-slate-500">
                        Người báo cáo: <strong>{report.reporterName}</strong> •{' '}
                        {new Date(report.createdAt).toLocaleString('vi-VN')}
                        {report.roomId && (
                          <>
                            {' • '}
                            <Link to={`/rooms/${report.roomId}`} className="text-blue-600 hover:underline inline-flex items-center gap-0.5">
                              {report.roomTitle || `Phòng #${report.roomId}`} <ExternalLink className="w-3 h-3" />
                            </Link>
                          </>
                        )}
                      </p>
                    </div>

                    {report.status === 'PENDING' && (
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          onClick={() => handleRejectReport(report)}
                          className="px-3.5 py-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 text-xs font-semibold flex items-center gap-1"
                        >
                          <XCircle className="w-4 h-4" /> Từ chối
                        </button>
                        <button
                          onClick={() => openProcessModal(report)}
                          className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold flex items-center gap-1.5 shadow-sm"
                        >
                          <CheckCircle2 className="w-4 h-4" /> Duyệt & Xử lý
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Description */}
                  <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/70 text-xs text-slate-800 whitespace-pre-line leading-relaxed">
                    <strong>Nội dung tố cáo:</strong> {report.description}
                  </div>

                  {/* Evidence Messages */}
                  {report.evidenceMessages && (
                    <div className="p-3.5 rounded-2xl bg-amber-50/70 border border-amber-200 space-y-1">
                      <span className="text-xs font-bold text-amber-800 flex items-center gap-1.5">
                        <MessageSquareWarning className="w-4 h-4" /> Đoạn tin nhắn vi phạm:
                      </span>
                      <p className="text-xs text-slate-700 whitespace-pre-line italic">{report.evidenceMessages}</p>
                    </div>
                  )}

                  {/* Evidence Images */}
                  {report.evidenceImages && report.evidenceImages.length > 0 && (
                    <div className="space-y-1.5">
                      <span className="text-xs font-semibold text-slate-700 block">
                        Hình ảnh bằng chứng ({report.evidenceImages.length}):
                      </span>
                      <div className="flex flex-wrap gap-2.5">
                        {report.evidenceImages.map((img, idx) => {
                          const fullUrl = img.startsWith('http') ? img : `${API_BASE}${img}`;
                          return (
                            <button
                              type="button"
                              key={idx}
                              onClick={() => setPreviewImage(fullUrl)}
                              className="w-24 h-24 rounded-xl overflow-hidden border border-slate-200 hover:opacity-85 transition-opacity"
                            >
                              <img src={fullUrl} alt={`Bằng chứng ${idx + 1}`} className="w-full h-full object-cover" />
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {report.adminNote && (
                    <p className="text-xs text-purple-700 bg-purple-50 px-3 py-2 rounded-xl border border-purple-100">
                      <strong>Ghi chú Admin:</strong> {report.adminNote}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Tab 2: Rooms Approval */}
      {activeTab === 'rooms' && (
        <div className="space-y-4">
          <div className="flex items-center gap-2 flex-wrap">
            {[
              { key: 'PENDING', label: 'Chờ duyệt' },
              { key: 'APPROVED', label: 'Đã duyệt' },
              { key: 'REJECTED', label: 'Đã từ chối' },
              { key: 'ALL', label: 'Tất cả' },
            ].map((item) => (
              <button
                key={item.key}
                onClick={() => {
                  setRoomApprovalFilter(item.key as any);
                  loadAdminRooms(item.key as any);
                }}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-colors ${
                  roomApprovalFilter === item.key
                    ? 'bg-slate-900 text-white'
                    : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          {isLoadingRooms ? (
            <div className="flex justify-center py-12">
              <Loader2 className="w-6 h-6 animate-spin text-purple-600" />
            </div>
          ) : adminRooms.length === 0 ? (
            <div className="bg-white rounded-3xl border border-slate-200 p-12 text-center text-xs text-slate-500">
              Không có tin phòng nào trong mục này.
            </div>
          ) : (
            <div className="space-y-3">
              {adminRooms.map((room) => {
                const thumbUrl = room.thumbnail
                  ? room.thumbnail.startsWith('http')
                    ? room.thumbnail
                    : `${API_BASE}${room.thumbnail}`
                  : null;
                return (
                  <div
                    key={room.id}
                    className="bg-white rounded-2xl border border-slate-200/80 p-4 sm:p-5 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="flex items-start gap-4">
                      <div className="w-24 h-20 rounded-xl bg-slate-100 overflow-hidden shrink-0 border border-slate-200">
                        {thumbUrl ? (
                          <img src={thumbUrl} alt={room.title} className="w-full h-full object-cover" />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-slate-400">
                            <Home className="w-6 h-6" />
                          </div>
                        )}
                      </div>
                      <div className="space-y-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                              room.approvalStatus === 'APPROVED'
                                ? 'bg-emerald-100 text-emerald-700'
                                : room.approvalStatus === 'REJECTED'
                                ? 'bg-red-100 text-red-700'
                                : 'bg-amber-100 text-amber-700'
                            }`}
                          >
                            {room.approvalStatus === 'APPROVED'
                              ? 'Đã duyệt'
                              : room.approvalStatus === 'REJECTED'
                              ? 'Đã từ chối'
                              : 'Chờ duyệt'}
                          </span>
                          <span className="text-[11px] text-slate-400">
                            #{room.id} • {new Date(room.createdAt).toLocaleString('vi-VN')}
                          </span>
                        </div>
                        <Link
                          to={`/rooms/${room.id}`}
                          className="font-bold text-slate-900 hover:text-blue-600 text-sm inline-flex items-center gap-1"
                        >
                          {room.title} <ExternalLink className="w-3.5 h-3.5" />
                        </Link>
                        <div className="text-xs text-slate-600">
                          Giá:{' '}
                          <strong className="text-red-600">
                            {(room.price || 0).toLocaleString('vi-VN')} đ/tháng
                          </strong>{' '}
                          • Diện tích: <strong>{room.area} m²</strong> • Chủ trọ:{' '}
                          <strong>{room.ownerName}</strong>
                        </div>
                        <div className="text-[11px] text-slate-500">
                          {[room.address, room.wardName, room.districtName, room.provinceName]
                            .filter(Boolean)
                            .join(', ')}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {room.approvalStatus !== 'APPROVED' && (
                        <button
                          onClick={() => handleApproveRoom(room, 'APPROVED')}
                          className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 shadow-xs"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" /> Duyệt tin
                        </button>
                      )}
                      {room.approvalStatus !== 'REJECTED' && (
                        <button
                          onClick={() => handleApproveRoom(room, 'REJECTED')}
                          className="px-3.5 py-2 rounded-xl bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 text-xs font-semibold inline-flex items-center gap-1.5"
                        >
                          <XCircle className="w-3.5 h-3.5" /> Từ chối
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Tab 3: Users Management */}
      {activeTab === 'users' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-white p-3 rounded-2xl border border-slate-200/80 shadow-xs">
            <div className="flex items-center gap-2 flex-wrap">
              {[
                { key: 'ALL', label: 'Tất cả tài khoản' },
                { key: 'LANDLORD', label: 'Chủ trọ' },
                { key: 'TENANT', label: 'Người thuê' },
              ].map((item) => (
                <button
                  key={item.key}
                  onClick={() => {
                    setUserRoleFilter(item.key as any);
                    loadUsers(item.key as any, userKeyword);
                  }}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-colors ${
                    userRoleFilter === item.key
                      ? 'bg-slate-900 text-white'
                      : 'bg-slate-50 text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                loadUsers(userRoleFilter, userKeyword);
              }}
              className="flex items-center gap-2"
            >
              <div className="relative flex-1 sm:w-64">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={userKeyword}
                  onChange={(e) => setUserKeyword(e.target.value)}
                  placeholder="Tìm tên, SĐT, email..."
                  className="w-full pl-9 pr-3 py-1.5 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500"
                />
              </div>
              <button
                type="submit"
                className="px-3.5 py-1.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-semibold"
              >
                Tìm
              </button>
            </form>
          </div>

          {isLoadingUsers ? (
            <div className="flex justify-center py-12">
              <Loader2 className="w-6 h-6 animate-spin text-purple-600" />
            </div>
          ) : usersList.length === 0 ? (
            <div className="bg-white rounded-3xl border border-slate-200 p-12 text-center text-xs text-slate-500">
              Không tìm thấy tài khoản nào phù hợp.
            </div>
          ) : (
            <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase">
                      <th className="py-3.5 px-4">Người dùng</th>
                      <th className="py-3.5 px-4">Vai trò</th>
                      <th className="py-3.5 px-4">Liên hệ</th>
                      <th className="py-3.5 px-4">Uy tín</th>
                      <th className="py-3.5 px-4">Trạng thái</th>
                      <th className="py-3.5 px-4 text-right">Thao tác</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-xs">
                    {usersList.map((u) => {
                      const uRole = typeof u.role === 'string' ? u.role : u.role?.name || '';
                      const isBlocked = u.status === 'BLOCKED';
                      const isAdminUser = uRole.toUpperCase() === 'ADMIN';

                      return (
                        <tr key={u.id} className="hover:bg-slate-50/70 transition-colors">
                          <td className="py-3.5 px-4">
                            <div className="flex items-center gap-3">
                              <div className="w-9 h-9 rounded-full bg-gradient-to-tr from-blue-600 to-indigo-600 text-white flex items-center justify-center font-bold text-xs shrink-0 overflow-hidden">
                                {u.avatar ? (
                                  <img src={u.avatar} alt={u.fullName} className="w-full h-full object-cover" />
                                ) : (
                                  u.fullName?.charAt(0).toUpperCase() || 'U'
                                )}
                              </div>
                              <div>
                                <div className="font-bold text-slate-900">{u.fullName}</div>
                                <div className="text-[11px] text-slate-400">@{u.username}</div>
                              </div>
                            </div>
                          </td>
                          <td className="py-3.5 px-4">
                            <span
                              className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                                uRole === 'ADMIN'
                                  ? 'bg-purple-100 text-purple-700'
                                  : uRole === 'LANDLORD'
                                  ? 'bg-emerald-100 text-emerald-700'
                                  : 'bg-blue-100 text-blue-700'
                              }`}
                            >
                              {uRole === 'ADMIN' ? 'Admin' : uRole === 'LANDLORD' ? 'Chủ trọ' : 'Người thuê'}
                            </span>
                          </td>
                          <td className="py-3.5 px-4 text-slate-600">
                            <div>{u.phone || 'Chưa có SĐT'}</div>
                            <div className="text-[11px] text-slate-400">{u.email}</div>
                          </td>
                          <td className="py-3.5 px-4">
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 font-bold border border-amber-200">
                              <Star className="w-3 h-3 text-amber-500 fill-amber-500" />
                              {u.reputationScore ?? 100}
                            </span>
                          </td>
                          <td className="py-3.5 px-4">
                            {isBlocked ? (
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-red-100 text-red-700">
                                <ShieldBan className="w-3 h-3" /> Đã khóa
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-700">
                                Hoạt động
                              </span>
                            )}
                          </td>
                          <td className="py-3.5 px-4 text-right">
                            {!isAdminUser && (
                              <div className="inline-flex items-center justify-end gap-2">
                                <button
                                  onClick={() => openReputationModal(u)}
                                  className="px-3 py-1.5 rounded-xl text-[11px] font-semibold inline-flex items-center gap-1 transition-colors bg-amber-50 text-amber-700 hover:bg-amber-100 border border-amber-200"
                                >
                                  <Star className="w-3.5 h-3.5" /> Trừ / Sửa uy tín
                                </button>
                                <button
                                  onClick={() => handleToggleUserStatus(u)}
                                  className={`px-3 py-1.5 rounded-xl text-[11px] font-semibold inline-flex items-center gap-1 transition-colors ${
                                    isBlocked
                                      ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200'
                                      : 'bg-red-50 text-red-600 hover:bg-red-100 border border-red-200'
                                  }`}
                                >
                                  {isBlocked ? (
                                    <>
                                      <Unlock className="w-3.5 h-3.5" /> Mở khóa
                                    </>
                                  ) : (
                                    <>
                                      <Lock className="w-3.5 h-3.5" /> Khóa
                                    </>
                                  )}
                                </button>
                              </div>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Tab 3: Community Posts */}
      {activeTab === 'community' && (
        <div className="space-y-4">
          {isLoadingPosts ? (
            <div className="flex justify-center py-12">
              <Loader2 className="w-6 h-6 animate-spin text-purple-600" />
            </div>
          ) : communityPosts.length === 0 ? (
            <div className="bg-white rounded-3xl border border-slate-200 p-12 text-center text-xs text-slate-500">
              Chưa có bài đăng cộng đồng nào.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {communityPosts.map((post) => (
                <div key={post.id} className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3 shadow-xs">
                  <div className="flex items-start justify-between gap-2">
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                        post.postType === 'SCAM_ALERT'
                          ? 'bg-red-100 text-red-700'
                          : 'bg-blue-100 text-blue-700'
                      }`}
                    >
                      {post.postType === 'SCAM_ALERT' ? 'Cảnh giác vi phạm' : 'Tìm người ở ghép'}
                    </span>
                    <button
                      onClick={() => handleDeleteCommunityPost(post.id)}
                      className="p-1.5 rounded-lg text-red-600 hover:bg-red-50 transition-colors"
                      title="Xóa bài đăng"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                  <h4 className="font-bold text-sm text-slate-900">{post.title}</h4>
                  <p className="text-xs text-slate-600 line-clamp-3">{post.content}</p>
                  <div className="text-[11px] text-slate-400 pt-1 flex justify-between">
                    <span>Đăng bởi: {post.authorName}</span>
                    <span>{new Date(post.createdAt).toLocaleDateString('vi-VN')}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Approve & Process Modal */}
      {selectedReport && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full shadow-2xl border border-slate-200 overflow-hidden">
            <div className="px-6 py-4 bg-purple-50 border-b border-purple-100 flex items-center justify-between">
              <h3 className="font-bold text-slate-900 text-base">Xử lý báo cáo vi phạm #{selectedReport.id}</h3>
              <button
                onClick={() => setSelectedReport(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleApproveReport} className="p-6 space-y-4">
              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 text-xs space-y-1">
                <div>
                  Chủ trọ: <strong className="text-slate-900">{selectedReport.reportedUserName || 'N/A'}</strong>
                </div>
                <div className="text-slate-500">Lý do: {getReasonLabel(selectedReport.reason)}</div>
              </div>

              <label className="flex items-start gap-3 p-3.5 rounded-2xl border border-red-200 bg-red-50/40 cursor-pointer">
                <input
                  type="checkbox"
                  checked={lockAccount}
                  onChange={(e) => setLockAccount(e.target.checked)}
                  className="mt-0.5 rounded text-red-600"
                />
                <div className="text-xs">
                  <strong className="text-red-800 block">Khóa tài khoản chủ trọ (BLOCKED)</strong>
                  <span className="text-slate-600">
                    Chủ trọ sẽ không thể đăng nhập và toàn bộ phòng trọ của người này sẽ bị ẩn ngay lập tức.
                  </span>
                </div>
              </label>

              <label className="flex items-start gap-3 p-3.5 rounded-2xl border border-amber-200 bg-amber-50/40 cursor-pointer">
                <input
                  type="checkbox"
                  checked={publishWarning}
                  onChange={(e) => setPublishWarning(e.target.checked)}
                  className="mt-0.5 rounded text-amber-600"
                />
                <div className="text-xs">
                  <strong className="text-amber-900 block">Đăng bài cảnh giác lên mục "Ở ghép & Cảnh giác"</strong>
                  <span className="text-slate-600">
                    Tự động đăng bài kèm hình ảnh và đoạn tin nhắn bằng chứng để cộng đồng phòng tránh.
                  </span>
                </div>
              </label>

              {publishWarning && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Tiêu đề bài cảnh báo</label>
                  <input
                    type="text"
                    value={warningTitle}
                    onChange={(e) => setWarningTitle(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Ghi chú xử lý của Admin</label>
                <textarea
                  rows={2}
                  value={adminNote}
                  onChange={(e) => setAdminNote(e.target.value)}
                  placeholder="VD: Đã xác minh tin nhắn ép cọc và ảnh chuyển khoản..."
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>

              <div className="flex gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setSelectedReport(null)}
                  className="flex-1 py-2.5 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={isProcessing}
                  className="flex-1 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-sm disabled:opacity-50"
                >
                  {isProcessing && <Loader2 className="w-4 h-4 animate-spin" />}
                  Xác nhận xử lý
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Reputation Adjustment Modal */}
      {reputationTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4">
          <div className="bg-white w-full max-w-md rounded-3xl shadow-2xl border border-slate-200 overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-amber-50/70">
              <div className="flex items-center gap-2 text-amber-800 font-bold text-sm">
                <Star className="w-5 h-5 text-amber-500 fill-amber-500" />
                Điều chỉnh điểm uy tín
              </div>
              <button
                onClick={() => setReputationTarget(null)}
                className="p-1.5 rounded-full hover:bg-slate-200/60 text-slate-500"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleAdjustReputation} className="p-6 space-y-4">
              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 text-xs space-y-1">
                <div className="font-bold text-slate-900 text-sm">{reputationTarget.fullName}</div>
                <div className="text-slate-500">
                  Vai trò:{' '}
                  <strong className="text-slate-700">
                    {(typeof reputationTarget.role === 'string'
                      ? reputationTarget.role
                      : reputationTarget.role?.name) === 'LANDLORD'
                      ? 'Chủ trọ'
                      : 'Người thuê'}
                  </strong>
                </div>
                <div className="text-slate-600 pt-1">
                  Điểm hiện tại:{' '}
                  <strong className="text-amber-700">{reputationTarget.reputationScore ?? 100}</strong>
                  {' -> '}
                  Điểm sau điều chỉnh:{' '}
                  <strong
                    className={
                      reputationDelta < 0 ? 'text-red-600' : 'text-emerald-600'
                    }
                  >
                    {Math.max(
                      0,
                      Math.min(100, (reputationTarget.reputationScore ?? 100) + (reputationDelta || 0))
                    )}
                  </strong>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-2">
                  Chọn mức trừ / cộng nhanh
                </label>
                <div className="flex flex-wrap gap-2">
                  {[-5, -10, -20, -30, 5, 10].map((val) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => setReputationDelta(val)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-colors ${
                        reputationDelta === val
                          ? val < 0
                            ? 'bg-red-600 text-white border-red-600'
                            : 'bg-emerald-600 text-white border-emerald-600'
                          : val < 0
                          ? 'bg-red-50 text-red-700 border-red-200 hover:bg-red-100'
                          : 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                      }`}
                    >
                      {val > 0 ? `+${val}` : val}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Hoặc nhập số điểm tùy chỉnh (âm để trừ, dương để cộng)
                </label>
                <input
                  type="number"
                  value={reputationDelta}
                  onChange={(e) => setReputationDelta(Number(e.target.value))}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Lý do (tùy chọn)
                </label>
                <textarea
                  rows={2}
                  value={reputationReason}
                  onChange={(e) => setReputationReason(e.target.value)}
                  placeholder="VD: Bom lịch hẹn xem phòng / Đăng tin sai thông tin..."
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>

              <div className="flex gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setReputationTarget(null)}
                  className="flex-1 py-2.5 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={isAdjustingReputation}
                  className="flex-1 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-sm disabled:opacity-50"
                >
                  {isAdjustingReputation && <Loader2 className="w-4 h-4 animate-spin" />}
                  Xác nhận
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Image Lightbox */}
      {previewImage && (
        <div
          onClick={() => setPreviewImage(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 p-4 cursor-zoom-out"
        >
          <img src={previewImage} alt="Bằng chứng" className="max-w-full max-h-[90vh] rounded-2xl shadow-2xl" />
        </div>
      )}
    </div>
  );
};
