package com.trofinder.controller;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.trofinder.dto.request.CommunityPostCreateRequest;
import com.trofinder.dto.response.ApiResponse;
import com.trofinder.dto.response.CommunityPostResponse;
import com.trofinder.enums.PostStatus;
import com.trofinder.enums.PostType;
import com.trofinder.service.interfaces.CommunityPostService;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/community-posts")
@RequiredArgsConstructor
public class CommunityPostController {

    private final CommunityPostService communityPostService;

    @GetMapping
    public ResponseEntity<ApiResponse<List<CommunityPostResponse>>> getPosts(
            @RequestParam(required = false) PostType type,
            @RequestParam(required = false) String keyword) {

        return ResponseEntity.ok(
                ApiResponse.<List<CommunityPostResponse>>builder()
                        .success(true)
                        .message("Lấy danh sách bài đăng cộng đồng thành công")
                        .data(communityPostService.getPosts(type, keyword))
                        .build());
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<CommunityPostResponse>> getPostById(@PathVariable Long id) {
        return ResponseEntity.ok(
                ApiResponse.<CommunityPostResponse>builder()
                        .success(true)
                        .message("Lấy chi tiết bài đăng thành công")
                        .data(communityPostService.getPostById(id))
                        .build());
    }

    @PostMapping
    public ResponseEntity<ApiResponse<CommunityPostResponse>> createPost(
            @Valid @RequestBody CommunityPostCreateRequest request) {

        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.<CommunityPostResponse>builder()
                        .success(true)
                        .message("Đăng bài thành công")
                        .data(communityPostService.createPost(request))
                        .build());
    }

    @PutMapping("/{id}/status")
    public ResponseEntity<ApiResponse<CommunityPostResponse>> updateStatus(
            @PathVariable Long id,
            @RequestParam PostStatus status) {

        return ResponseEntity.ok(
                ApiResponse.<CommunityPostResponse>builder()
                        .success(true)
                        .message("Cập nhật trạng thái bài đăng thành công")
                        .data(communityPostService.updateStatus(id, status))
                        .build());
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<ApiResponse<Void>> deletePost(@PathVariable Long id) {
        communityPostService.deletePost(id);
        return ResponseEntity.ok(
                ApiResponse.<Void>builder()
                        .success(true)
                        .message("Xóa bài đăng thành công")
                        .build());
    }
}
