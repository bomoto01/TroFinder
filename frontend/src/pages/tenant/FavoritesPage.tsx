import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Heart, MapPin, Trash2, Loader2, GitCompareArrows, Eye } from 'lucide-react';
import { favoriteService, FavoriteItem } from '../../services/favorite.service';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:8080';

export const FavoritesPage: React.FC = () => {
  const navigate = useNavigate();
  const [items, setItems] = useState<FavoriteItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedCompare, setSelectedCompare] = useState<number[]>([]);

  useEffect(() => {
    favoriteService
      .getMyFavorites()
      .then((list) => setItems(list))
      .catch(() => setItems([]))
      .finally(() => setLoading(false));
  }, []);

  const handleRemove = async (roomId: number) => {
    try {
      await favoriteService.removeFavorite(roomId);
      setItems((prev) => prev.filter((item) => item.roomId !== roomId));
      setSelectedCompare((prev) => prev.filter((id) => id !== roomId));
    } catch {
      alert('Không thể xóa phòng khỏi danh sách yêu thích.');
    }
  };

  const toggleCompare = (roomId: number) => {
    setSelectedCompare((prev) => {
      if (prev.includes(roomId)) return prev.filter((id) => id !== roomId);
      if (prev.length >= 3) {
        alert('Chỉ có thể so sánh tối đa 3 phòng cùng lúc.');
        return prev;
      }
      return [...prev, roomId];
    });
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center py-20">
        <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
            <Heart className="w-6 h-6 text-red-500 fill-red-500" />
            Phòng trọ đã lưu ({items.length})
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Chọn từ 2 đến 3 phòng để so sánh trực tiếp giá cả, diện tích, điện nước và tiện ích
          </p>
        </div>

        {selectedCompare.length >= 2 && (
          <button
            type="button"
            onClick={() => navigate(`/compare?ids=${selectedCompare.join(',')}`)}
            className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold inline-flex items-center gap-2 shadow-sm"
          >
            <GitCompareArrows className="w-4 h-4" />
            So sánh ({selectedCompare.length} phòng)
          </button>
        )}
      </div>

      {items.length === 0 ? (
        <div className="bg-white rounded-3xl border border-slate-200 p-16 text-center space-y-3">
          <Heart className="w-10 h-10 text-slate-300 mx-auto" />
          <p className="text-sm font-semibold text-slate-700">Bạn chưa lưu phòng nào</p>
          <p className="text-xs text-slate-500">Hãy bấm nút trái tim trên phòng bạn thích để xem lại dễ dàng hơn.</p>
          <Link
            to="/rooms"
            className="inline-block mt-2 px-5 py-2.5 rounded-xl bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700"
          >
            Khám phá phòng trọ
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {items.map((item) => {
            const thumb = item.thumbnail
              ? item.thumbnail.startsWith('http')
                ? item.thumbnail
                : `${API_BASE}${item.thumbnail}`
              : 'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=800&q=80';
            const checked = selectedCompare.includes(item.roomId);

            return (
              <div
                key={item.roomId}
                className={`bg-white rounded-2xl border overflow-hidden shadow-xs flex flex-col transition-all ${
                  checked ? 'border-blue-500 ring-2 ring-blue-500/20' : 'border-slate-200/80'
                }`}
              >
                <div className="relative h-48 bg-slate-100">
                  <img src={thumb} alt={item.title} className="w-full h-full object-cover" />
                  <button
                    type="button"
                    onClick={() => handleRemove(item.roomId)}
                    title="Bỏ lưu"
                    className="absolute top-3 right-3 p-2 rounded-full bg-white/95 text-red-500 hover:bg-red-50 shadow-sm"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                  <div className="space-y-1.5">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="text-base font-bold text-red-600">
                        {(item.price || 0).toLocaleString('vi-VN')} đ/tháng
                      </span>
                      <span className="text-xs font-semibold text-slate-600 bg-slate-100 px-2 py-0.5 rounded">
                        {item.area} m²
                      </span>
                    </div>
                    <Link
                      to={`/rooms/${item.roomId}`}
                      className="font-bold text-sm text-slate-900 hover:text-blue-600 line-clamp-2 block"
                    >
                      {item.title}
                    </Link>
                    <p className="text-xs text-slate-500 flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">{item.address}</span>
                    </p>
                  </div>

                  <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                    <label className="flex items-center gap-1.5 text-xs font-medium text-slate-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleCompare(item.roomId)}
                        className="rounded text-blue-600"
                      />
                      So sánh
                    </label>

                    <div className="flex items-center gap-3 text-[11px] text-slate-400">
                      <span className="inline-flex items-center gap-1">
                        <Eye className="w-3.5 h-3.5" /> {item.viewCount || 0}
                      </span>
                      <Link
                        to={`/rooms/${item.roomId}`}
                        className="font-semibold text-blue-600 hover:text-blue-700"
                      >
                        Xem chi tiết →
                      </Link>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
