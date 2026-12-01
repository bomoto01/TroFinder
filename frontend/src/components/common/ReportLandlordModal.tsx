import React, { useState } from 'react';
import { reportService } from '../../services/report.service';
import { communityService } from '../../services/community.service';
import { Message } from '../../types';
import {
  ShieldAlert,
  X,
  Upload,
  Loader2,
  CheckCircle2,
  MessageSquareWarning,
  Image as ImageIcon,
  Trash2,
} from 'lucide-react';

interface ReportLandlordModalProps {
  isOpen: boolean;
  onClose: () => void;
  roomId?: number;
  roomTitle?: string;
  reportedUserId?: number;
  reportedUserName?: string;
  availableMessages?: Message[];
}

const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080';

export const ReportLandlordModal: React.FC<ReportLandlordModalProps> = ({
  isOpen,
  onClose,
  roomId,
  roomTitle,
  reportedUserId,
  reportedUserName,
  availableMessages = [],
}) => {
  const [reason, setReason] = useState<'SCAM' | 'WRONG_PRICE' | 'WRONG_INFORMATION' | 'SPAM' | 'OTHER'>('SCAM');
  const [description, setDescription] = useState('');
  const [evidenceMessages, setEvidenceMessages] = useState('');
  const [evidenceImages, setEvidenceImages] = useState<string[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  if (!isOpen) return null;

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    setIsUploading(true);
    setError('');
    try {
      const urls = await communityService.uploadImages(files, 'evidence');
      setEvidenceImages((prev) => [...prev, ...(urls || [])]);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Không thể tải ảnh bằng chứng lên.');
    } finally {
      setIsUploading(false);
    }
  };

  const handleAppendChatMessage = (msg: Message) => {
    const snippet = `[${msg.senderName}]: ${msg.content}`;
    setEvidenceMessages((prev) => (prev ? `${prev}\n${snippet}` : snippet));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!description.trim()) {
      setError('Vui lòng nhập mô tả chi tiết hành vi vi phạm.');
      return;
    }

    setIsSubmitting(true);
    setError('');
    try {
      await reportService.createReport({
        roomId,
        reportedUserId,
        reason,
        description: description.trim(),
        evidenceImages,
        evidenceMessages: evidenceMessages.trim() || undefined,
      });
      setSuccess(true);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Không thể gửi báo cáo. Vui lòng thử lại.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResetAndClose = () => {
    setDescription('');
    setEvidenceMessages('');
    setEvidenceImages([]);
    setError('');
    setSuccess(false);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 overflow-y-auto">
      <div className="bg-white rounded-3xl max-w-xl w-full shadow-2xl border border-slate-200 overflow-hidden my-8">
        <div className="px-6 py-4 bg-red-50 border-b border-red-100 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-red-100 text-red-600 flex items-center justify-center">
              <ShieldAlert className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-slate-900 text-base">Báo cáo chủ trọ / Vi phạm</h3>
              <p className="text-xs text-slate-500">
                {reportedUserName ? `Đối tượng: ${reportedUserName}` : 'Gửi bằng chứng để Admin kiểm duyệt'}
                {roomTitle ? ` • ${roomTitle}` : ''}
              </p>
            </div>
          </div>
          <button
            onClick={handleResetAndClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-red-100/60 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {success ? (
          <div className="p-8 text-center space-y-4">
            <div className="w-14 h-14 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <h4 className="text-lg font-bold text-slate-900">Đã gửi báo cáo tới Quản trị viên</h4>
            <p className="text-xs text-slate-600 max-w-md mx-auto leading-relaxed">
              Cảm ơn bạn đã chung tay bảo vệ cộng đồng TroFinder. Admin sẽ xem xét hình ảnh và đoạn tin nhắn bằng chứng để xử lý khóa tài khoản và đăng cảnh báo nếu vi phạm.
            </p>
            <button
              onClick={handleResetAndClose}
              className="px-6 py-2.5 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 transition-colors"
            >
              Đóng
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[80vh] overflow-y-auto">
            {error && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">
                {error}
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">Lý do báo cáo</label>
              <select
                value={reason}
                onChange={(e) => setReason(e.target.value as any)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-red-500/20 focus:border-red-500"
              >
                <option value="SCAM">Lừa đảo / Chiếm đoạt tiền cọc</option>
                <option value="WRONG_PRICE">Đăng sai giá / Phụ phí mập mờ</option>
                <option value="WRONG_INFORMATION">Thông tin, hình ảnh sai sự thật</option>
                <option value="SPAM">Spam / Quấy rối / Thái độ thiếu chuẩn mực</option>
                <option value="OTHER">Vi phạm nghiêm trọng khác</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Mô tả chi tiết sự việc <span className="text-red-500">*</span>
              </label>
              <textarea
                required
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Trình bày rõ hành vi lừa đảo, ép giá, giữ cọc hoặc thái độ vi phạm..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-red-500/20 focus:border-red-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5 flex items-center gap-1.5">
                <MessageSquareWarning className="w-4 h-4 text-amber-500" />
                Đoạn tin nhắn vi phạm (Bằng chứng)
              </label>
              {availableMessages.length > 0 && (
                <div className="mb-2 p-2.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
                  <span className="text-[11px] font-medium text-slate-500 block">
                    Bấm vào tin nhắn gần đây để trích dẫn nhanh:
                  </span>
                  <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto">
                    {availableMessages.slice(-8).map((msg) => (
                      <button
                        type="button"
                        key={msg.id}
                        onClick={() => handleAppendChatMessage(msg)}
                        className="text-[11px] px-2.5 py-1 rounded-lg bg-white border border-slate-200 hover:border-red-300 hover:bg-red-50/50 text-slate-700 truncate max-w-[220px] transition-colors"
                        title={msg.content}
                      >
                        + {msg.senderName}: {msg.content}
                      </button>
                    ))}
                  </div>
                </div>
              )}
              <textarea
                rows={3}
                value={evidenceMessages}
                onChange={(e) => setEvidenceMessages(e.target.value)}
                placeholder="Dán đoạn tin nhắn vi phạm hoặc nội dung trao đổi làm bằng chứng..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-red-500/20 focus:border-red-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5 flex items-center gap-1.5">
                <ImageIcon className="w-4 h-4 text-blue-500" />
                Hình ảnh bằng chứng (Ảnh chụp màn hình tin nhắn, chuyển khoản...)
              </label>
              <label className="flex items-center justify-center gap-2 w-full py-3 px-4 border-2 border-dashed border-slate-300 rounded-xl hover:border-red-400 hover:bg-red-50/30 cursor-pointer transition-colors text-xs font-semibold text-slate-600">
                {isUploading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin text-red-500" /> Đang tải ảnh lên...
                  </>
                ) : (
                  <>
                    <Upload className="w-4 h-4 text-red-500" /> Chọn ảnh bằng chứng (có thể chọn nhiều ảnh)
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

              {evidenceImages.length > 0 && (
                <div className="grid grid-cols-3 sm:grid-cols-4 gap-2.5 mt-3">
                  {evidenceImages.map((imgUrl, idx) => (
                    <div key={idx} className="relative group aspect-square rounded-xl overflow-hidden border border-slate-200 bg-slate-100">
                      <img
                        src={imgUrl.startsWith('http') ? imgUrl : `${API_BASE}${imgUrl}`}
                        alt={`Bằng chứng ${idx + 1}`}
                        className="w-full h-full object-cover"
                      />
                      <button
                        type="button"
                        onClick={() => setEvidenceImages((prev) => prev.filter((_, i) => i !== idx))}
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
                onClick={handleResetAndClose}
                className="flex-1 py-2.5 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Hủy
              </button>
              <button
                type="submit"
                disabled={isSubmitting || isUploading}
                className="flex-1 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-sm disabled:opacity-50"
              >
                {isSubmitting && <Loader2 className="w-4 h-4 animate-spin" />}
                Gửi báo cáo vi phạm
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
