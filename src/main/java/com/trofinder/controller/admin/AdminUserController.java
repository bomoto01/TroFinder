package com.trofinder.controller.admin;

import java.util.List;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.trofinder.dto.response.ApiResponse;
import com.trofinder.dto.response.UserResponse;
import com.trofinder.enums.UserStatus;
import com.trofinder.service.interfaces.UserService;

import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/admin/users")
@RequiredArgsConstructor
public class AdminUserController {

    private final UserService userService;

    @GetMapping
    public ResponseEntity<ApiResponse<List<UserResponse>>> getUsers(
            @RequestParam(required = false) String role,
            @RequestParam(required = false) String keyword) {

        return ResponseEntity.ok(
                ApiResponse.<List<UserResponse>>builder()
                        .success(true)
                        .message("Lấy danh sách người dùng thành công")
                        .data(userService.getUsersForAdmin(role, keyword))
                        .build());
    }

    @PutMapping("/{id}/status")
    public ResponseEntity<ApiResponse<UserResponse>> updateUserStatus(
            @PathVariable Long id,
            @RequestParam UserStatus status) {

        return ResponseEntity.ok(
                ApiResponse.<UserResponse>builder()
                        .success(true)
                        .message(status == UserStatus.BLOCKED ? "Đã khóa tài khoản người dùng" : "Đã mở khóa tài khoản người dùng")
                        .data(userService.updateUserStatus(id, status))
                        .build());
    }

    @PutMapping("/{id}/reputation")
    public ResponseEntity<ApiResponse<UserResponse>> adjustReputation(
            @PathVariable Long id,
            @RequestParam Integer delta,
            @RequestParam(required = false) String reason) {

        String msg = delta < 0
                ? "Đã trừ " + Math.abs(delta) + " điểm uy tín"
                : "Đã cộng " + delta + " điểm uy tín";

        return ResponseEntity.ok(
                ApiResponse.<UserResponse>builder()
                        .success(true)
                        .message(msg)
                        .data(userService.adjustReputation(id, delta, reason))
                        .build());
    }
}
