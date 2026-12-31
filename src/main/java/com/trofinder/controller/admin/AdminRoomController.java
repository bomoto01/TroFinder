package com.trofinder.controller.admin;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.trofinder.dto.response.ApiResponse;
import com.trofinder.dto.response.RoomSummaryResponse;
import com.trofinder.enums.ApprovalStatus;
import com.trofinder.service.interfaces.RoomService;

import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/admin/rooms")
@RequiredArgsConstructor
public class AdminRoomController {

    private final RoomService roomService;

    @GetMapping
    public ResponseEntity<ApiResponse<Page<RoomSummaryResponse>>> getRooms(
            @RequestParam(required = false) ApprovalStatus status,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "50") int size) {

        Page<RoomSummaryResponse> result = roomService.getRoomsForAdmin(status, PageRequest.of(page, size));
        return ResponseEntity.ok(
                ApiResponse.<Page<RoomSummaryResponse>>builder()
                        .success(true)
                        .message("Lấy danh sách phòng cần duyệt thành công")
                        .data(result)
                        .build());
    }

    @PutMapping("/{id}/approval")
    public ResponseEntity<ApiResponse<RoomSummaryResponse>> approveRoom(
            @PathVariable Long id,
            @RequestParam ApprovalStatus status,
            @RequestParam(required = false) String reason) {

        String message = status == ApprovalStatus.APPROVED
                ? "Đã duyệt bài đăng phòng trọ"
                : "Đã từ chối bài đăng phòng trọ";

        return ResponseEntity.ok(
                ApiResponse.<RoomSummaryResponse>builder()
                        .success(true)
                        .message(message)
                        .data(roomService.approveRoom(id, status, reason))
                        .build());
    }
}
