import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { roomService } from '../../services/room.service';
import { amenityService, AmenityItem } from '../../services/amenity.service';
import { LocationPicker } from '../../components/common/LocationPicker';
import { Save, Loader2, ArrowLeft, Trash2, Video } from 'lucide-react';

export const RoomEditPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const roomId = Number(id);
  const navigate = useNavigate();

  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [roomType, setRoomType] = useState('BOARDING_HOUSE');
  const [price, setPrice] = useState<number>(3000000);
  const [deposit, setDeposit] = useState<number>(3000000);
  const [electricPrice, setElectricPrice] = useState<number>(3500);
  const [waterPrice, setWaterPrice] = useState<number>(25000);
  const [area, setArea] = useState<number>(25);
  const [quantity, setQuantity] = useState<number>(1);
  const [address, setAddress] = useState('');
  const [provinceId, setProvinceId] = useState<number | undefined>(undefined);
  const [districtId, setDistrictId] = useState<number | undefined>(undefined);
  const [wardId, setWardId] = useState<number>(1);
  const [latitude, setLatitude] = useState<number | undefined>(undefined);
  const [longitude, setLongitude] = useState<number | undefined>(undefined);
  const [contactName, setContactName] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [zaloPhone, setZaloPhone] = useState('');

  const [existingImages, setExistingImages] = useState<string[]>([]);
  const [existingVideos, setExistingVideos] = useState<string[]>([]);
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [selectedVideo, setSelectedVideo] = useState<File | null>(null);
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

  useEffect(() => {
    if (!roomId) return;
    roomService
      .getRoomById(roomId)
      .then((room) => {
        setTitle(room.title || '');
        setDescription(room.description || '');
        setRoomType(room.roomType || 'BOARDING_HOUSE');
        setPrice(room.price || 0);
        setDeposit(room.deposit || 0);
        setElectricPrice(room.electricPrice || 0);
        setWaterPrice(room.waterPrice || 0);
        setArea(room.area || 20);
        setQuantity(room.quantity || 1);
        setAddress(room.address || '');
        setProvinceId(room.provinceId);
        setDistrictId(room.districtId);
        setWardId(room.wardId || 1);
        setLatitude(room.latitude);
        setLongitude(room.longitude);
        setContactName(room.contactName || '');
        setContactPhone(room.contactPhone || '');
        setZaloPhone(room.zaloPhone || '');
        setExistingImages(room.imageUrls || []);
        setExistingVideos(room.videoUrls || []);
      })
      .catch(() => {
        alert('Không thể tải thông tin phòng.');
        navigate('/landlord/dashboard');
      })
      .finally(() => setIsLoading(false));
  }, [roomId, navigate]);

  const handleDeleteExistingVideo = async () => {
    if (!window.confirm('Bạn muốn xóa video hiện tại của phòng này?')) return;
    try {
      await roomService.deleteVideo(roomId);
      setExistingVideos([]);
    } catch (err: any) {
      alert(err.response?.data?.message || 'Không thể xóa video.');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      await roomService.updateRoom(roomId, {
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

      if (selectedFiles.length > 0) {
        try {
          await roomService.uploadImages(roomId, selectedFiles);
        } catch {
          // ignore
        }
      }

      if (selectedVideo) {
        try {
          await roomService.uploadVideo(roomId, selectedVideo);
        } catch {
          // ignore
        }
      }

      alert('Cập nhật tin phòng thành công!');
      navigate(`/rooms/${roomId}`);
    } catch (err: any) {
      alert(err.response?.data?.message || 'Không thể cập nhật thông tin phòng.');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex justify-center items-center py-20">
        <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto px-4 py-8 space-y-6">
      <button
        onClick={() => navigate(-1)}
        className="text-xs font-semibold text-slate-500 hover:text-slate-800 flex items-center gap-1"
      >
        <ArrowLeft className="w-3.5 h-3.5" /> Quay lại
      </button>

      <div>
        <h1 className="text-2xl font-bold text-slate-900">Chỉnh sửa tin phòng</h1>
        <p className="text-xs text-slate-500 mt-1">Cập nhật thông tin, vị trí trên bản đồ, hình ảnh hoặc video</p>
      </div>

      <form onSubmit={handleSubmit} className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/80 shadow-md space-y-6">
        <div>
          <label className="text-xs font-semibold text-slate-700 block mb-1">Tiêu đề bài đăng *</label>
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="w-full p-3 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-none"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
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

          <div>
            <label className="text-xs font-semibold text-slate-700 block mb-1">Số lượng phòng</label>
            <input
              type="number"
              min={1}
              value={quantity}
              onChange={(e) => setQuantity(Number(e.target.value))}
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
              onChange={(e) => setPrice(Number(e.target.value))}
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
              onChange={(e) => setDeposit(Number(e.target.value))}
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
          provinceId={provinceId}
          districtId={districtId}
          wardId={wardId}
          address={address}
          latitude={latitude}
          longitude={longitude}
          onAddressChange={setAddress}
          onWardChange={setWardId}
          onCoordinatesChange={(lat, lng) => {
            setLatitude(lat);
            setLongitude(lng);
          }}
        />

        <div>
          <label className="text-xs font-semibold text-slate-700 block mb-1">Mô tả phòng</label>
          <textarea
            rows={4}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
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

        {existingImages.length > 0 && (
          <div>
            <label className="text-xs font-semibold text-slate-700 block mb-2">
              Ảnh hiện tại ({existingImages.length} ảnh)
            </label>
            <div className="flex flex-wrap gap-2">
              {existingImages.map((url, idx) => (
                <img
                  key={idx}
                  src={url}
                  alt={`Ảnh ${idx + 1}`}
                  className="w-20 h-20 object-cover rounded-xl border border-slate-200"
                />
              ))}
            </div>
          </div>
        )}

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
          <label className="text-xs font-semibold text-slate-700 block mb-1">Thêm hình ảnh mới (tùy chọn)</label>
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
        </div>

        {existingVideos.length > 0 && (
          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs text-slate-700">
              <Video className="w-4 h-4 text-blue-600" />
              <span>Phòng đang có {existingVideos.length} video giới thiệu</span>
            </div>
            <button
              type="button"
              onClick={handleDeleteExistingVideo}
              className="px-3 py-1.5 rounded-lg bg-red-50 text-red-600 hover:bg-red-100 text-xs font-semibold inline-flex items-center gap-1"
            >
              <Trash2 className="w-3.5 h-3.5" /> Xóa video
            </button>
          </div>
        )}

        <div>
          <label className="text-xs font-semibold text-slate-700 block mb-1">Upload video mới (tùy chọn)</label>
          <input
            type="file"
            accept="video/mp4,video/webm,video/quicktime"
            onChange={(e) => setSelectedVideo(e.target.files?.[0] || null)}
            className="w-full p-2.5 text-xs border border-slate-300 rounded-xl bg-slate-50"
          />
        </div>

        <button
          type="submit"
          disabled={isSubmitting}
          className="w-full py-3.5 bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm rounded-xl shadow-md transition-colors flex items-center justify-center gap-2"
        >
          {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
          Lưu thay đổi
        </button>
      </form>
    </div>
  );
};
