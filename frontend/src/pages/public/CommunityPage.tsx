import React, { useState, useEffect } from 'react';
import { communityService } from '../../services/community.service';
import { authService } from '../../services/auth.service';
import { CommunityPost } from '../../types';
import {
  Users,
  AlertTriangle,
  Search,
  PlusCircle,
  MapPin,
  Phone,
  DollarSign,
  Loader2,
  X,
  Upload,
  Trash2,
  CheckCircle2,
  MessageSquareWarning,
  ShieldBan,
  Calendar,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080';

export const CommunityPage: React.FC = () => {
  const navigate = useNavigate();
  const currentUser = authService.getCurrentUser();
  const rawRole = typeof currentUser?.role === 'string' ? currentUser.role : currentUser?.role?.name || '';
  const isAdmin = rawRole.replace(/^ROLE_/, '').toUpperCase() === 'ADMIN';

  const [posts, setPosts] = useState<CommunityPost[]>([]);
  const [filterType, setFilterType] = useState<'' | 'ROOMMATE' | 'SCAM_ALERT'>('');
  const [keyword, setKeyword] = useState('');
  const [isLoading, setIsLoading] = useState(true);

  // Create Post Modal
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [budget, setBudget] = useState('');
  const [areaLocation, setAreaLocation] = useState('');
  const [preferredGender, setPreferredGender] = useState('ALL');
  const [contactPhone, setContactPhone] = useState(currentUser?.phone || '');
  const [imageUrls, setImageUrls] = useState<string[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  // Image Lightbox
  const [previewImage, setPreviewImage] = useState<string | null>(null);

  useEffect(() => {
    loadPosts();
  }, [filterType]);

  const loadPosts = async (searchKw = keyword) => {
    setIsLoading(true);
    try {
      const data = await communityService.getPosts(filterType, searchKw);
      setPosts(data || []);
    } catch (err) {
      console.error('Lỗi tải bài đăng cộng đồng:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    loadPosts(keyword);
  };

  const handleOpenCreateModal = () => {
    if (!currentUser) {
      navigate('/login');
      return;
    }
    setContactPhone(currentUser.phone || '');
    setShowCreateModal(true);
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    setIsUploading(true);
    setFormError('');
    try {
      const urls = await communityService.uploadImages(files, 'community');
      setImageUrls((prev) => [...prev, ...(urls || [])]);
    } catch (err: any) {
      setFormError(err.response?.data?.message || 'Không thể tải ảnh lên.');
    } finally {
      setIsUploading(false);
    }
  };

  const handleCreatePost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !content.trim()) {
      setFormError('Vui lòng nhập đầy đủ tiêu đề và nội dung.');
      return;
    }

    setIsSubmitting(true);
    setFormError('');
    try {
      await communityService.createPost({
        postType: 'ROOMMATE',
        title: title.trim(),
        content: content.trim(),
        budget: budget ? Number(budget) : undefined,
        areaLocation: areaLocation.trim() || undefined,
        preferredGender,
        contactPhone: contactPhone.trim() || undefined,
        imageUrls,
      });

      setShowCreateModal(false);
      setTitle('');
      setContent('');
      setBudget('');
      setAreaLocation('');
      setPreferredGender('ALL');
      setImageUrls([]);
      loadPosts();
    } catch (err: any) {
      setFormError(err.response?.data?.message || 'Đăng bài thất bại. Vui lòng thử lại.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleToggleStatus = async (post: CommunityPost) => {
    const nextStatus = post.status === 'ACTIVE' ? 'CLOSED' : 'ACTIVE';
    try {
      const updated = await communityService.updateStatus(post.id, nextStatus);
      setPosts((prev) => prev.map((p) => (p.id === post.id ? updated : p)));
    } catch (err) {
      alert('Không thể cập nhật trạng thái bài đăng.');
    }
  };

  const handleDeletePost = async (id: number) => {
    if (!window.confirm('Bạn có chắc chắn muốn xóa bài đăng này?')) return;
    try {
      await communityService.deletePost(id);
      setPosts((prev) => prev.filter((p) => p.id !== id));
    } catch (err) {
      alert('Không thể xóa bài đăng.');
    }
  };

  const getGenderLabel = (g?: string) => {
    switch (g) {
      case 'MALE':
        return 'Tìm bạn nam';
      case 'FEMALE':
        return 'Tìm bạn nữ';
      default:
        return 'Không yêu cầu giới tính';
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 rounded-3xl p-6 sm:p-8 text-white shadow-lg flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 text-xs font-semibold backdrop-blur-xs">
            <Users className="w-4 h-4" /> Cộng đồng TroFinder
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold">Tìm người ở ghép & Cảnh giác lừa đảo</h1>
          <p className="text-xs sm:text-sm text-blue-100 max-w-2xl">
            Kết nối bạn cùng phòng uy tín để chia sẻ chi phí, đồng thời theo dõi các cảnh báo vi phạm đã được Quản trị viên kiểm duyệt.
          </p>
        </div>

        <button
          onClick={handleOpenCreateModal}
          className="px-5 py-3 rounded-2xl bg-white text-blue-700 hover:bg-blue-50 font-bold text-xs sm:text-sm flex items-center gap-2 shadow-md transition-all shrink-0"
        >
          <PlusCircle className="w-4 h-4" />
          Đăng tin tìm người ở ghép
        </button>
      </div>

      {/* Filter & Search Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 bg-white p-3 rounded-2xl border border-slate-200/80 shadow-xs">
        <div className="flex items-center gap-2 overflow-x-auto">
          <button
            onClick={() => setFilterType('')}
            className={`px-4 py-2 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap ${
              filterType === '' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            Tất cả bài đăng
          </button>
          <button
            onClick={() => setFilterType('ROOMMATE')}
            className={`px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap ${
              filterType === 'ROOMMATE' ? 'bg-blue-600 text-white' : 'text-slate-600 hover:bg-blue-50'
            }`}
          >
            <Users className="w-3.5 h-3.5" /> Tìm người ở ghép
          </button>
          <button
            onClick={() => setFilterType('SCAM_ALERT')}
            className={`px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap ${
              filterType === 'SCAM_ALERT' ? 'bg-red-600 text-white' : 'text-red-600 hover:bg-red-50'
            }`}
          >
            <AlertTriangle className="w-3.5 h-3.5" /> Cảnh giác lừa đảo
          </button>
        </div>

        <form onSubmit={handleSearch} className="flex items-center gap-2">
          <div className="relative flex-1 sm:w-64">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              placeholder="Tìm khu vực, tiêu đề..."
              className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
            />
          </div>
          <button
            type="submit"
            className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold"
          >
            Tìm
          </button>
        </form>
      </div>

      {/* Posts List */}
      {isLoading ? (
        <div className="flex flex-col items-center justify-center py-20 space-y-2">
          <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
          <p className="text-xs text-slate-400">Đang tải bài đăng cộng đồng...</p>
        </div>
      ) : posts.length === 0 ? (
        <div className="text-center py-16 bg-white rounded-3xl border border-slate-200/80 p-8 space-y-3">
          <Users className="w-12 h-12 text-slate-300 mx-auto" />
          <h3 className="text-sm font-bold text-slate-700">Chưa có bài đăng nào phù hợp</h3>
          <p className="text-xs text-slate-400">Hãy là người đầu tiên đăng tin tìm bạn ở ghép tại khu vực của bạn!</p>
        </div>
      ) : (
        <div className="space-y-5">
          {posts.map((post) => {
            const isAlert = post.postType === 'SCAM_ALERT';
            const canManage = isAdmin || (currentUser && currentUser.id === post.authorId);

            return (
              <div
                key={post.id}
                className={`rounded-3xl p-6 shadow-xs border transition-all space-y-4 ${
                  isAlert
                    ? 'bg-red-50/40 border-red-200 ring-1 ring-red-100'
                    : 'bg-white border-slate-200/80 hover:border-slate-300'
                }`}
              >
                {/* Card Header */}
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div
                      className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-sm shrink-0 ${
                        isAlert ? 'bg-red-600 text-white' : 'bg-blue-100 text-blue-700'
                      }`}
                    >
                      {isAlert ? <AlertTriangle className="w-5 h-5" /> : post.authorName?.charAt(0).toUpperCase() || 'U'}
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-bold text-sm text-slate-900">{post.authorName}</span>
                        {isAlert ? (
                          <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-red-600 text-white flex items-center gap-1">
                            <AlertTriangle className="w-3 h-3" /> CẢNH GIÁC VI PHẠM
                          </span>
                        ) : (
                          <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-blue-50 text-blue-700 border border-blue-200">
                            Tìm người ở ghép
                          </span>
                        )}
                        {post.status === 'CLOSED' && (
                          <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-slate-200 text-slate-700">
                            Đã tìm được
                          </span>
                        )}
                      </div>
                      <span className="text-[11px] text-slate-400 flex items-center gap-1 mt-0.5">
                        <Calendar className="w-3 h-3" />
                        {post.createdAt ? new Date(post.createdAt).toLocaleString('vi-VN') : ''}
                      </span>
                    </div>
                  </div>

                  {canManage && (
                    <div className="flex items-center gap-2">
                      {!isAlert && (
                        <button
                          onClick={() => handleToggleStatus(post)}
                          className="px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 flex items-center gap-1"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                          {post.status === 'ACTIVE' ? 'Đánh dấu đã tìm được' : 'Mở lại tin'}
                        </button>
                      )}
                      <button
                        onClick={() => handleDeletePost(post.id)}
                        className="p-1.5 rounded-xl border border-red-200 text-red-600 hover:bg-red-50 transition-colors"
                        title="Xóa bài đăng"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                </div>

                {/* Alert Target Info */}
                {isAlert && post.reportedUserName && (
                  <div className="p-3.5 rounded-2xl bg-white border border-red-200 flex flex-wrap items-center justify-between gap-2">
                    <div className="text-xs text-slate-800">
                      <span className="text-slate-500">Tài khoản bị cảnh báo: </span>
                      <strong className="text-red-700 text-sm">{post.reportedUserName}</strong>
                      {post.contactPhone && <span className="text-slate-500 ml-2">• SĐT: {post.contactPhone}</span>}
                    </div>
                    {post.reportedUserStatus === 'BLOCKED' && (
                      <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-slate-900 text-white flex items-center gap-1">
                        <ShieldBan className="w-3.5 h-3.5 text-red-400" /> ĐÃ KHÓA TÀI KHOẢN
                      </span>
                    )}
                  </div>
                )}

                {/* Title & Content */}
                <div className="space-y-2">
                  <h2 className={`text-base sm:text-lg font-bold ${isAlert ? 'text-red-800' : 'text-slate-900'}`}>
                    {post.title}
                  </h2>
                  <p className="text-sm text-slate-700 whitespace-pre-line leading-relaxed">{post.content}</p>
                </div>

                {/* Roommate Metadata */}
                {!isAlert && (
                  <div className="flex flex-wrap items-center gap-3 text-xs">
                    {post.budget && (
                      <span className="px-3 py-1.5 rounded-xl bg-emerald-50 text-emerald-700 font-semibold border border-emerald-100 flex items-center gap-1">
                        <DollarSign className="w-3.5 h-3.5" />
                        Ngân sách: {Number(post.budget).toLocaleString('vi-VN')} đ/tháng
                      </span>
                    )}
                    {post.areaLocation && (
                      <span className="px-3 py-1.5 rounded-xl bg-slate-50 text-slate-700 font-medium border border-slate-200 flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-blue-600" />
                        {post.areaLocation}
                      </span>
                    )}
                    <span className="px-3 py-1.5 rounded-xl bg-indigo-50 text-indigo-700 font-medium border border-indigo-100">
                      {getGenderLabel(post.preferredGender)}
                    </span>
                    {post.contactPhone && (
                      <a
                        href={`tel:${post.contactPhone}`}
                        className="px-3 py-1.5 rounded-xl bg-blue-600 text-white font-semibold hover:bg-blue-700 flex items-center gap-1 shadow-xs"
                      >
                        <Phone className="w-3.5 h-3.5" />
                        Liên hệ: {post.contactPhone}
                      </a>
                    )}
                  </div>
                )}

                {/* Evidence Messages for Scam Alert */}
                {isAlert && post.evidenceMessages && (
                  <div className="p-4 rounded-2xl bg-amber-50/70 border border-amber-200 space-y-1.5">
                    <span className="text-xs font-bold text-amber-800 flex items-center gap-1.5">
                      <MessageSquareWarning className="w-4 h-4" /> Bằng chứng tin nhắn vi phạm:
                    </span>
                    <p className="text-xs text-slate-700 whitespace-pre-line italic bg-white/80 p-3 rounded-xl border border-amber-100">
                      {post.evidenceMessages}
                    </p>
                  </div>
                )}

                {/* Images */}
                {post.imageUrls && post.imageUrls.length > 0 && (
                  <div className="space-y-1.5">
                    {isAlert && (
                      <span className="text-xs font-bold text-red-700 block">Hình ảnh bằng chứng đính kèm:</span>
                    )}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                      {post.imageUrls.map((url, idx) => {
                        const fullUrl = url.startsWith('http') ? url : `${API_BASE}${url}`;
                        return (
                          <button
                            type="button"
                            key={idx}
                            onClick={() => setPreviewImage(fullUrl)}
                            className="aspect-video sm:aspect-square rounded-2xl overflow-hidden border border-slate-200 bg-slate-100 hover:opacity-90 transition-opacity"
                          >
                            <img src={fullUrl} alt={`Ảnh ${idx + 1}`} className="w-full h-full object-cover" />
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Create Roommate Post Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-xl w-full shadow-2xl border border-slate-200 overflow-hidden my-8">
            <div className="px-6 py-4 bg-blue-50 border-b border-blue-100 flex items-center justify-between">
              <div>
                <h3 className="font-bold text-slate-900 text-base">Đăng tin tìm người ở ghép</h3>
                <p className="text-xs text-slate-500">Chia sẻ thông tin phòng hoặc nhu cầu tìm bạn ở cùng</p>
              </div>
              <button
                onClick={() => setShowCreateModal(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-blue-100/60"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreatePost} className="p-6 space-y-4 max-h-[80vh] overflow-y-auto">
              {formError && (
                <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">{formError}</div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Tiêu đề bài đăng <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="VD: Tìm 1 bạn nữ ở ghép chung cư mini gần ĐH Bách Khoa"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">Khu vực mong muốn</label>
                  <input
                    type="text"
                    value={areaLocation}
                    onChange={(e) => setAreaLocation(e.target.value)}
                    placeholder="VD: Hai Bà Trưng, Cầu Giấy..."
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">Ngân sách / người (VNĐ)</label>
                  <input
                    type="number"
                    min="0"
                    value={budget}
                    onChange={(e) => setBudget(e.target.value)}
                    placeholder="VD: 1800000"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">Yêu cầu giới tính</label>
                  <select
                    value={preferredGender}
                    onChange={(e) => setPreferredGender(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                  >
                    <option value="ALL">Không yêu cầu</option>
                    <option value="MALE">Nam</option>
                    <option value="FEMALE">Nữ</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">Số điện thoại liên hệ</label>
                  <input
                    type="tel"
                    value={contactPhone}
                    onChange={(e) => setContactPhone(e.target.value)}
                    placeholder="VD: 0912345678"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Mô tả chi tiết <span className="text-red-500">*</span>
                </label>
                <textarea
                  required
                  rows={4}
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  placeholder="Mô tả về phòng hiện tại, thói quen sinh hoạt, giờ giấc, chi phí điện nước..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">Hình ảnh phòng / minh họa</label>
                <label className="flex items-center justify-center gap-2 w-full py-3 px-4 border-2 border-dashed border-slate-300 rounded-xl hover:border-blue-400 hover:bg-blue-50/30 cursor-pointer transition-colors text-xs font-semibold text-slate-600">
                  {isUploading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin text-blue-600" /> Đang tải ảnh lên...
                    </>
                  ) : (
                    <>
                      <Upload className="w-4 h-4 text-blue-600" /> Chọn ảnh tải lên
                    </>
                  )}
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    onChange={handleImageUpload}
                    className="hidden"
                    disabled={isUploading}
                  />
                </label>

                {imageUrls.length > 0 && (
                  <div className="grid grid-cols-3 sm:grid-cols-4 gap-2.5 mt-3">
                    {imageUrls.map((url, idx) => (
                      <div key={idx} className="relative group aspect-square rounded-xl overflow-hidden border border-slate-200">
                        <img
                          src={url.startsWith('http') ? url : `${API_BASE}${url}`}
                          alt={`Preview ${idx + 1}`}
                          className="w-full h-full object-cover"
                        />
                        <button
                          type="button"
                          onClick={() => setImageUrls((prev) => prev.filter((_, i) => i !== idx))}
                          className="absolute top-1 right-1 p-1 rounded-lg bg-slate-900/70 text-white opacity-0 group-hover:opacity-100 transition-opacity"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex gap-2.5 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="flex-1 py-2.5 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting || isUploading}
                  className="flex-1 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-sm disabled:opacity-50"
                >
                  {isSubmitting && <Loader2 className="w-4 h-4 animate-spin" />}
                  Đăng bài ngay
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
          <img src={previewImage} alt="Xem ảnh lớn" className="max-w-full max-h-[90vh] rounded-2xl shadow-2xl" />
        </div>
      )}
    </div>
  );
};
