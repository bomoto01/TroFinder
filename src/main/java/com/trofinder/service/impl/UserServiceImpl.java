package com.trofinder.service.impl;

import java.time.LocalDateTime;
import java.util.List;

import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.trofinder.dto.request.ChangePasswordRequest;
import com.trofinder.dto.request.NotificationCreateRequest;
import com.trofinder.dto.request.UpdateProfileRequest;
import com.trofinder.enums.NotificationType;
import com.trofinder.service.interfaces.NotificationService;
import com.trofinder.dto.response.UserResponse;
import com.trofinder.entity.Room;
import com.trofinder.entity.User;
import com.trofinder.enums.RoomStatus;
import com.trofinder.enums.UserStatus;
import com.trofinder.exception.BadRequestException;
import com.trofinder.exception.DuplicateResourceException;
import com.trofinder.exception.ResourceNotFoundException;
import com.trofinder.mapper.UserMapper;
import com.trofinder.repository.RoomRepository;
import com.trofinder.repository.UserRepository;
import com.trofinder.service.interfaces.UserService;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class UserServiceImpl implements UserService {

    private final UserRepository userRepository;
    private final RoomRepository roomRepository;
    private final UserMapper userMapper;
    private final PasswordEncoder passwordEncoder;
    private final NotificationService notificationService;

    /**
     * Lấy thông tin người dùng đang đăng nhập
     */
    @Override
    @Transactional
    public UserResponse getCurrentUser() {
        User user = getAuthenticatedUser();
        // Cập nhật thời gian hoạt động gần nhất
        user.setLastActiveAt(LocalDateTime.now());
        return userMapper.toResponse(user);
    }

    /**
     * Cập nhật thông tin cá nhân
     */
    @Override
    @Transactional
    public UserResponse updateProfile(UpdateProfileRequest request) {
        User user = getAuthenticatedUser();

        if (request.getPhone() != null && !request.getPhone().trim().isEmpty()) {
            String newPhone = request.getPhone().trim();
            if (!newPhone.equals(user.getPhone())) {
                userRepository.findByPhone(newPhone).ifPresent(existing -> {
                    if (!existing.getId().equals(user.getId())) {
                        throw new DuplicateResourceException("Số điện thoại đã được sử dụng bởi tài khoản khác.");
                    }
                });
                user.setPhone(newPhone);
            }
        }

        user.setFullName(request.getFullName().trim());
        if (request.getZaloPhone() != null) {
            user.setZaloPhone(request.getZaloPhone().trim());
        }
        if (request.getAvatar() != null && !request.getAvatar().trim().isEmpty()) {
            user.setAvatar(request.getAvatar().trim());
        }

        user.setUpdatedAt(LocalDateTime.now());
        User savedUser = userRepository.save(user);
        return userMapper.toResponse(savedUser);
    }

    /**
     * Đổi mật khẩu
     */
    @Override
    @Transactional
    public void changePassword(ChangePasswordRequest request) {
        if (!request.getNewPassword().equals(request.getConfirmPassword())) {
            throw new BadRequestException("Mật khẩu mới và xác nhận mật khẩu không khớp.");
        }

        User user = getAuthenticatedUser();

        if (!passwordEncoder.matches(request.getOldPassword(), user.getPassword())) {
            throw new BadRequestException("Mật khẩu hiện tại không chính xác.");
        }

        user.setPassword(passwordEncoder.encode(request.getNewPassword()));
        user.setUpdatedAt(LocalDateTime.now());
        userRepository.save(user);
    }

    @Override
    @Transactional(readOnly = true)
    public List<UserResponse> getUsersForAdmin(String role, String keyword) {
        return userRepository.searchUsersForAdmin(role, keyword)
                .stream()
                .map(userMapper::toResponse)
                .toList();
    }

    @Override
    @Transactional
    public UserResponse updateUserStatus(Long userId, UserStatus status) {
        User target = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy người dùng."));

        if (target.getRole() != null && "ADMIN".equalsIgnoreCase(target.getRole().getName()) && status == UserStatus.BLOCKED) {
            throw new BadRequestException("Không thể khóa tài khoản Quản trị viên.");
        }

        target.setStatus(status);
        target.setUpdatedAt(LocalDateTime.now());
        User saved = userRepository.save(target);

        if (status == UserStatus.BLOCKED) {
            List<Room> rooms = roomRepository.findByOwnerIdAndDeletedFalse(target.getId());
            for (Room r : rooms) {
                r.setStatus(RoomStatus.HIDDEN);
            }
            roomRepository.saveAll(rooms);
        }

        return userMapper.toResponse(saved);
    }

    @Override
    @Transactional
    public UserResponse adjustReputation(Long userId, Integer delta, String reason) {
        if (delta == null || delta == 0) {
            throw new BadRequestException("Số điểm điều chỉnh phải khác 0.");
        }

        User target = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy người dùng."));

        if (target.getRole() != null && "ADMIN".equalsIgnoreCase(target.getRole().getName())) {
            throw new BadRequestException("Không thể điều chỉnh điểm uy tín của Quản trị viên.");
        }

        int current = target.getReputationScore() != null ? target.getReputationScore() : 100;
        int updatedScore = Math.max(0, Math.min(100, current + delta));

        target.setReputationScore(updatedScore);
        target.setUpdatedAt(LocalDateTime.now());
        User saved = userRepository.save(target);

        try {
            String trimmedReason = reason != null ? reason.trim() : "";
            String actionText = delta < 0
                    ? "bị trừ " + Math.abs(delta) + " điểm uy tín"
                    : "được cộng " + delta + " điểm uy tín";
            String content = "Tài khoản của bạn " + actionText
                    + " (điểm hiện tại: " + updatedScore + ")."
                    + (!trimmedReason.isEmpty() ? " Lý do: " + trimmedReason : "");
            notificationService.create(NotificationCreateRequest.builder()
                    .userId(saved.getId())
                    .title("Cập nhật điểm uy tín")
                    .content(content)
                    .type(NotificationType.SYSTEM)
                    .referenceId(saved.getId())
                    .build());
        } catch (Exception ignored) {
            // Không làm gián đoạn việc cập nhật điểm uy tín
        }

        return userMapper.toResponse(saved);
    }

    private User getAuthenticatedUser() {
        Authentication authentication =
                SecurityContextHolder.getContext().getAuthentication();

        String username = authentication.getName();

        return userRepository
                .findByUsername(username)
                .orElseThrow(() ->
                        new ResourceNotFoundException("Không tìm thấy thông tin người dùng."));
    }

}
