import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { GitCompareArrows, Loader2, ArrowLeft, Star, CheckCircle2 } from 'lucide-react';
import { roomService } from '../../services/room.service';
import { RoomDetail } from '../../types';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:8080';

export const CompareRoomsPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const [rooms, setRooms] = useState<RoomDetail[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const rawIds = searchParams.get('ids') || '';
    const ids = rawIds
      .split(',')
      .map((s) => Number(s.trim()))
      .filter((n) => !Number.isNaN(n) && n > 0)
      .slice(0, 3);

    if (ids.length === 0) {
      setLoading(false);
      return;
    }

    Promise.all(ids.map((id) => roomService.getRoomById(id).catch(() => null)))
      .then((res) => setRooms(res.filter((r): r is RoomDetail => Boolean(r))))
      .finally(() => setLoading(false));
  }, [searchParams]);

  if (loading) {
    return (
      <div className="flex justify-center items-center py-20">
        <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <Link to="/favorites" className="text-xs font-semibold text-slate-500 hover:text-slate-800 inline-flex items-center gap-1 mb-2">
            <ArrowLeft className="w-3.5 h-3.5" /> Quay lại phòng đã lưu
          </Link>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
            <GitCompareArrows className="w-6 h-6 text-blue-600" />
            So sánh phòng trọ
          </h1>
        </div>
      </div>

      {rooms.length < 2 ? (
        <div className="bg-white rounded-3xl border border-slate-200 p-12 text-center space-y-3">
          <p className="text-sm font-semibold text-slate-700">Hãy chọn ít nhất 2 phòng từ mục Phòng đã lưu để so sánh.</p>
          <Link to="/favorites" className="inline-block px-5 py-2.5 rounded-xl bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700">
            Đến Phòng đã lưu
          </Link>
        </div>
      ) : (
        <div className="bg-white rounded-3xl border border-slate-200 shadow-xs overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[680px]">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70">
                <th className="p-4 text-xs font-bold text-slate-500 uppercase w-44">Tiêu chí</th>
                {rooms.map((room) => {
                  const thumb = room.imageUrls?.[0] || room.thumbnail;
                  const fullThumb = thumb
                    ? thumb.startsWith('http')
                      ? thumb
                      : `${API_BASE}${thumb}`
                    : 'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=600&q=80';
                  return (
                    <th key={room.id} className="p-4 align-top">
                      <img src={fullThumb} alt={room.title} className="w-full h-36 object-cover rounded-xl mb-2 border border-slate-200" />
                      <Link to={`/rooms/${room.id}`} className="text-sm font-bold text-slate-900 hover:text-blue-600 line-clamp-2 block">
                        {room.title}
                      </Link>
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              <tr>
                <td className="p-4 font-bold text-slate-600 bg-slate-50/40">Giá thuê</td>
                {rooms.map((r) => (
                  <td key={r.id} className="p-4 font-bold text-red-600 text-sm">
                    {(r.price || 0).toLocaleString('vi-VN')} đ/tháng
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-4 font-bold text-slate-600 bg-slate-50/40">Tiền cọc</td>
                {rooms.map((r) => (
                  <td key={r.id} className="p-4 font-semibold text-slate-800">
                    {r.deposit ? `${r.deposit.toLocaleString('vi-VN')} đ` : 'Không yêu cầu'}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-4 font-bold text-slate-600 bg-slate-50/40">Diện tích</td>
                {rooms.map((r) => (
                  <td key={r.id} className="p-4 font-semibold text-slate-800">{r.area} m²</td>
                ))}
              </tr>
              <tr>
                <td className="p-4 font-bold text-slate-600 bg-slate-50/40">Giá điện</td>
                {rooms.map((r) => (
                  <td key={r.id} className="p-4 text-slate-700">
                    {r.electricPrice ? `${r.electricPrice.toLocaleString('vi-VN')} đ/kWh` : 'Theo giá nhà nước'}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-4 font-bold text-slate-600 bg-slate-50/40">Giá nước</td>
                {rooms.map((r) => (
                  <td key={r.id} className="p-4 text-slate-700">
                    {r.waterPrice ? `${r.waterPrice.toLocaleString('vi-VN')} đ/m³` : 'Thỏa thuận'}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-4 font-bold text-slate-600 bg-slate-50/40">Địa chỉ</td>
                {rooms.map((r) => (
                  <td key={r.id} className="p-4 text-slate-700">{r.address}</td>
                ))}
              </tr>
              <tr>
                <td className="p-4 font-bold text-slate-600 bg-slate-50/40">Chủ trọ & Uy tín</td>
                {rooms.map((r) => (
                  <td key={r.id} className="p-4 space-y-1">
                    <div className="font-semibold text-slate-900">{r.ownerName}</div>
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 font-bold border border-amber-200">
                      <Star className="w-3 h-3 text-amber-500 fill-amber-500" />
                      {r.ownerReputationScore ?? 100} điểm
                    </span>
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-4 font-bold text-slate-600 bg-slate-50/40">Tiện ích</td>
                {rooms.map((r) => (
                  <td key={r.id} className="p-4">
                    {r.amenities && r.amenities.length > 0 ? (
                      <div className="flex flex-wrap gap-1.5">
                        {r.amenities.map((a, idx) => (
                          <span key={idx} className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200">
                            <CheckCircle2 className="w-3 h-3" /> {a}
                          </span>
                        ))}
                      </div>
                    ) : (
                      <span className="text-slate-400">Chưa cập nhật</span>
                    )}
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
