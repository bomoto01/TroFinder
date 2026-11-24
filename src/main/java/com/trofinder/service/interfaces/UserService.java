package com.trofinder.service.interfaces;

import com.trofinder.dto.request.ChangePasswordRequest;
import com.trofinder.dto.request.UpdateProfileRequest;
import com.trofinder.dto.response.UserResponse;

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

}
