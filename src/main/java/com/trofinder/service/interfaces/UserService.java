package com.trofinder.service.interfaces;

import java.util.List;

import com.trofinder.dto.request.ChangePasswordRequest;
import com.trofinder.dto.request.UpdateProfileRequest;
import com.trofinder.dto.response.UserResponse;
import com.trofinder.enums.UserStatus;

public interface UserService {

    /**
     * Lấy thông tin người dùng đang đăng nhập
     */
    UserResponse getCurrentUser();

    /**
     * Cập nhật thông tin cá nhân
     */
    UserResponse updateProfile(UpdateProfileRequest request);

    /**
     * Đổi mật khẩu
     */
    void changePassword(ChangePasswordRequest request);

    /**
     * Admin lấy danh sách người dùng (Chủ trọ / Người thuê)
     */
    List<UserResponse> getUsersForAdmin(String role, String keyword);

    /**
     * Admin khóa / mở khóa tài khoản người dùng
     */
    UserResponse updateUserStatus(Long userId, UserStatus status);

    /**
     * Admin trừ hoặc điều chỉnh điểm uy tín của người dùng (Chủ trọ / Người thuê)
     */
    UserResponse adjustReputation(Long userId, Integer delta, String reason);

}
