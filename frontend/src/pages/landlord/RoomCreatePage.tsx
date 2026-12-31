import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { roomService } from '../../services/room.service';
import { authService } from '../../services/auth.service';
import { aiService } from '../../services/ai.service';
import { amenityService, AmenityItem } from '../../services/amenity.service';
import { Loader2, PlusCircle, ArrowLeft, Sparkles, Wand2 } from 'lucide-react';
import { LocationPicker, AiLocationHint } from '../../components/common/LocationPicker';

export const RoomCreatePage: React.FC = () => {
  const navigate = useNavigate();
  const currentUser = authService.getCurrentUser();

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [roomType, setRoomType] = useState('BOARDING_HOUSE');
  const [price, setPrice] = useState<number>(3000000);
  const [deposit, setDeposit] = useState<number>(3000000);
  const [depositEditedManually, setDepositEditedManually] = useState(false);
  const [electricPrice, setElectricPrice] = useState<number>(3500);
  const [waterPrice, setWaterPrice] = useState<number>(25000);
  const [area, setArea] = useState<number>(25);
  const [quantity, setQuantity] = useState<number>(1);
  const [address, setAddress] = useState('');
  const [wardId, setWardId] = useState<number>(1); // Default ward ID
  const [latitude, setLatitude] = useState<number | undefined>(undefined);
  const [longitude, setLongitude] = useState<number | undefined>(undefined);
  const [contactName, setContactName] = useState(currentUser?.fullName || '');
  const [contactPhone, setContactPhone] = useState(currentUser?.phone || '');
  const [zaloPhone, setZaloPhone] = useState(currentUser?.phone || '');
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [selectedVideo, setSelectedVideo] = useState<File | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Amenities
  const [amenitiesList, setAmenitiesList] = useState<AmenityItem[]>([]);
  const [selectedAmenityIds, setSelectedAmenityIds] = useState<number[]>([]);

  useEffect(() => {
    amenityService.getAll().then(setAmenitiesList).catch(() => {});
  }, []);

  const toggleAmenity = (id: number) => {
    setSelectedAmenityIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  // AI Draft Assistant
  const [aiRawText, setAiRawText] = useState('');
  const [isAiGenerating, setIsAiGenerating] = useState(false);
  const [aiMessage, setAiMessage] = useState<string | null>(null);
  const [aiLocationHint, setAiLocationHint] = useState<AiLocationHint | undefined>(undefined);

  const handleAiFill = async (mode: 'AUTO_FILL' | 'REWRITE') => {
    if (mode === 'AUTO_FILL' && !aiRawText.trim()) {
      alert('Vui lòng nhập hoặc dán đoạn mô tả phòng để AI tự điền.');
      return;
    }

    setIsAiGenerating(true);
    setAiMessage(null);
    try {
      const res = await aiService.generateRoomDraft({
        mode,
        rawText: aiRawText,
        title,
        roomType,
        area,
        price,
        deposit,
        electricPrice,
        waterPrice,
        address,
        description,
      });

      if (res.title) setTitle(res.title);
      if (mode === 'AUTO_FILL') {
        if (res.roomType) setRoomType(res.roomType);
        if (res.area) setArea(Number(res.area));
        if (res.price) setPrice(Number(res.price));
        if (res.deposit !== undefined && res.deposit !== null) {
          setDeposit(Number(res.deposit));
          setDepositEditedManually(true);
        } else if (res.price) {
          setDeposit(Number(res.price));
          setDepositEditedManually(false);
        }
        if (res.electricPrice) setElectricPrice(Number(res.electricPrice));
        if (res.waterPrice) setWaterPrice(Number(res.waterPrice));
        if (res.address) setAddress(res.address);
        setAiLocationHint({
          provinceName: res.provinceName,
          districtName: res.districtName,
          wardName: res.wardName,
          address: res.address,
          rawText: aiRawText,
          triggerKey: Date.now(),
        });
        if (amenitiesList.length > 0) {
          const lowerRaw = aiRawText.toLowerCase();
          const matchedIds = amenitiesList
            .filter((a) => a.name && lowerRaw.includes(a.name.toLowerCase()))
            .map((a) => a.id);
          if (matchedIds.length > 0) {
            setSelectedAmenityIds((prev) => Array.from(new Set([...prev, ...matchedIds])));
          }
        }
      }
      if (res.description) setDescription(res.description);

      setAiMessage(
        mode === 'AUTO_FILL'
          ? `Đã tự động điền thông tin & viết mô tả (${res.modelProvider || 'AI'}). Bạn hãy kiểm tra lại và chọn Tỉnh/Quận/Phường nếu cần.`
          : `AI đã viết lại tiêu đề & mô tả khớp với thông số phòng (${res.modelProvider || 'AI'}).`
      );
    } catch (err: any) {
      alert(err.response?.data?.message || 'AI không thể xử lý lúc này. Vui lòng thử lại.');
    } finally {
      setIsAiGenerating(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      const room = await roomService.createRoom({
        title,
        description,
        roomType,
        price,
        deposit,
        electricPrice,
        waterPrice,
        area,
        quantity,
        address,
        wardId,
        latitude,
        longitude,
        contactName,
        contactPhone,
        zaloPhone,
        allowBooking: true,
        allowCall: true,
        allowChat: true,
        amenityIds: selectedAmenityIds,
      });

      if (selectedFiles.length > 0 && room.id) {
        try {
          await roomService.uploadImages(room.id, selectedFiles);
        } catch {
          // ignore upload error
        }
      }

      if (selectedVideo && room.id) {
        try {
          await roomService.uploadVideo(room.id, selectedVideo);
        } catch {
          // ignore video upload error
        }
      }

      alert('Đăng bài thành công! Bài đăng sẽ hiển thị sau khi hệ thống duyệt.');
      navigate(`/rooms/${room.id}`);
    } catch (err: any) {
      alert(err.response?.data?.message || 'Không thể đăng phòng. Vui lòng kiểm tra lại thông tin.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-4 py-8 space-y-6">
      <button
        onClick={() => navigate(-1)}
        className="text-xs font-semibold text-slate-500 hover:text-slate-800 flex items-center gap-1"
      >
        <ArrowLeft className="w-3.5 h-3.5" /> Quay lại
      </button>

      <div>
        <h1 className="text-2xl font-bold text-slate-900">Đăng tin cho thuê phòng</h1>
        <p className="text-xs text-slate-500 mt-1">Cung cấp đầy đủ thông tin để thu hút người thuê nhanh chóng</p>
      </div>

      <form onSubmit={handleSubmit} className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/80 shadow-md space-y-6">
        {/* AI Assistant Box */}
        <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-br from-indigo-50 via-blue-50 to-purple-50 border border-indigo-200/80 space-y-3">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-blue-600 to-indigo-600 text-white flex items-center justify-center shadow-xs">
                <Sparkles className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-slate-900">Trợ lý AI điền & viết bài đăng</h2>
                <p className="text-[11px] text-slate-600">
                  Dán mô tả có sẵn để AI tự điền các ô thông tin, hoặc để AI viết lại nội dung khớp với phòng
                </p>
              </div>
            </div>
          </div>

          <textarea
            rows={3}
            value={aiRawText}
            onChange={(e) => setAiRawText(e.target.value)}
            placeholder="VD: Cho thuê phòng trọ khép kín ngõ 68 Hồ Tùng Mậu, Cầu Giấy, 28m2, giá 3.5 triệu/tháng, cọc 1 tháng, điện 3.8k, nước 30k, có điều hòa, nóng lạnh, ban công thoáng mát..."
            className="w-full p-3 text-xs sm:text-sm border border-indigo-200 rounded-xl bg-white/95 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
          />

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={isAiGenerating}
              onClick={() => handleAiFill('AUTO_FILL')}
              className="px-4 py-2 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 shadow-xs disabled:opacity-50"
            >
              {isAiGenerating ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
              AI tự điền từ mô tả
            </button>

            <button
              type="button"
              disabled={isAiGenerating}
              onClick={() => handleAiFill('REWRITE')}
              className="px-4 py-2 rounded-xl bg-white hover:bg-indigo-50 text-indigo-700 border border-indigo-200 text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-50"
            >
              {isAiGenerating ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Wand2 className="w-3.5 h-3.5" />}
              AI viết lại / sinh mô tả khớp phòng
            </button>
          </div>

          {aiMessage && (
            <p className="text-[11px] font-medium text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-xl px-3 py-2">
              {aiMessage}
            </p>
          )}
        </div>

        <div>
          <label className="text-xs font-semibold text-slate-700 block mb-1">Tiêu đề bài đăng *</label>
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="VD: Phòng trọ khép kín full đồ ban công thoáng mát gần ĐH Quốc Gia..."
            className="w-full p-3 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-none"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="text-xs font-semibold text-slate-700 block mb-1">Loại phòng *</label>
            <select
              value={roomType}
              onChange={(e) => setRoomType(e.target.value)}
              className="w-full p-3 text-sm border border-slate-300 rounded-xl bg-white focus:ring-2 focus:ring-blue-500 focus:outline-none"
            >
              <option value="BOARDING_HOUSE">Phòng trọ</option>
              <option value="MINI_APARTMENT">Chung cư mini</option>
              <option value="APARTMENT">Chung cư</option>
              <option value="WHOLE_HOUSE">Nhà nguyên căn</option>
              <option value="HOMESTAY">Homestay</option>
            </select>
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-700 block mb-1">Diện tích (m²) *</label>
            <input
              type="number"
              required
              min={5}
              value={area}
              onChange={(e) => setArea(Number(e.target.value))}
              className="w-full p-3 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-none"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="text-xs font-semibold text-slate-700 block mb-1">Giá thuê (VNĐ/tháng) *</label>
            <input
              type="number"
              required
              min={100000}
              step={100000}
              value={price}
              onChange={(e) => {
                const nextPrice = Number(e.target.value);
                setPrice(nextPrice);
                if (!depositEditedManually) {
                  setDeposit(nextPrice);
                }
              }}
              className="w-full p-3 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-700 block mb-1">Tiền cọc (VNĐ)</label>
            <input
              type="number"
              min={0}
              step={100000}
              value={deposit}
              onChange={(e) => {
                setDeposit(Number(e.target.value));
                setDepositEditedManually(true);
              }}
              className="w-full p-3 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-none"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="text-xs font-semibold text-slate-700 block mb-1">Giá điện (VNĐ/kWh)</label>
            <input
              type="number"
              value={electricPrice}
              onChange={(e) => setElectricPrice(Number(e.target.value))}
              className="w-full p-3 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-700 block mb-1">Giá nước (VNĐ/m³ hoặc tháng)</label>
            <input
              type="number"
              value={waterPrice}
              onChange={(e) => setWaterPrice(Number(e.target.value))}
              className="w-full p-3 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-none"
            />
          </div>
        </div>

        <LocationPicker
          wardId={wardId}
          address={address}
          latitude={latitude}
          longitude={longitude}
          aiLocationHint={aiLocationHint}
          onAddressChange={setAddress}
          onWardChange={setWardId}
          onCoordinatesChange={(lat, lng) => {
            setLatitude(lat);
            setLongitude(lng);
          }}
        />

        <div>
          <div className="flex items-center justify-between mb-1">
            <label className="text-xs font-semibold text-slate-700">Mô tả phòng</label>
            <button
              type="button"
              disabled={isAiGenerating}
              onClick={() => handleAiFill('REWRITE')}
              className="text-[11px] font-semibold text-indigo-600 hover:text-indigo-700 inline-flex items-center gap-1"
            >
              <Wand2 className="w-3 h-3" /> AI viết lại cho hay hơn
            </button>
          </div>
          <textarea
            rows={4}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Mô tả nội thất, giờ giấc, an ninh, tiện ích xung quanh..."
            className="w-full p-3 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-none"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="text-xs font-semibold text-slate-700 block mb-1">Tên liên hệ *</label>
            <input
              type="text"
              required
              value={contactName}
              onChange={(e) => setContactName(e.target.value)}
              className="w-full p-3 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-700 block mb-1">Số điện thoại *</label>
            <input
              type="tel"
              required
              value={contactPhone}
              onChange={(e) => setContactPhone(e.target.value)}
              className="w-full p-3 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-700 block mb-1">Zalo</label>
            <input
              type="tel"
              value={zaloPhone}
              onChange={(e) => setZaloPhone(e.target.value)}
              className="w-full p-3 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-none"
            />
          </div>
        </div>

        {amenitiesList.length > 0 && (
          <div>
            <label className="text-xs font-semibold text-slate-700 block mb-2">
              Tiện ích phòng ({selectedAmenityIds.length} đã chọn)
            </label>
            <div className="flex flex-wrap gap-2">
              {amenitiesList.map((a) => {
                const active = selectedAmenityIds.includes(a.id);
                return (
                  <button
                    key={a.id}
                    type="button"
                    onClick={() => toggleAmenity(a.id)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-medium border transition-colors ${
                      active
                        ? 'bg-blue-600 text-white border-blue-600'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    {a.name}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <div>
          <label className="text-xs font-semibold text-slate-700 block mb-1">Hình ảnh phòng</label>
          <input
            type="file"
            multiple
            accept="image/*"
            onChange={(e) => {
              if (e.target.files) {
                setSelectedFiles(Array.from(e.target.files));
              }
            }}
            className="w-full p-2.5 text-xs border border-slate-300 rounded-xl bg-slate-50"
          />
          <span className="text-[11px] text-slate-400 mt-1 block">Chọn tối đa 20 ảnh (JPG, PNG)</span>
        </div>

        <div>
          <label className="text-xs font-semibold text-slate-700 block mb-1">Video giới thiệu phòng (tùy chọn)</label>
          <input
            type="file"
            accept="video/mp4,video/webm,video/quicktime"
            onChange={(e) => {
              const file = e.target.files?.[0] || null;
              setSelectedVideo(file);
            }}
            className="w-full p-2.5 text-xs border border-slate-300 rounded-xl bg-slate-50"
          />
          <span className="text-[11px] text-slate-400 mt-1 block">
            {selectedVideo
              ? `Đã chọn: ${selectedVideo.name} (${(selectedVideo.size / (1024 * 1024)).toFixed(1)} MB)`
              : 'Hỗ trợ định dạng MP4, WEBM hoặc MOV (tối đa 100MB)'}
          </span>
        </div>

        <button
          type="submit"
          disabled={isSubmitting}
          className="w-full py-3.5 bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm rounded-xl shadow-md transition-colors flex items-center justify-center gap-2"
        >
          {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <PlusCircle className="w-4 h-4" />}
          Đăng bài ngay
        </button>
      </form>
    </div>
  );
};
