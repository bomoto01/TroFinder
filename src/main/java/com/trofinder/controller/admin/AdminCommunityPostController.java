package com.trofinder.controller.admin;

import java.util.List;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.trofinder.dto.response.ApiResponse;
import com.trofinder.dto.response.CommunityPostResponse;
import com.trofinder.service.interfaces.CommunityPostService;

import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/admin/community-posts")
@RequiredArgsConstructor
public class AdminCommunityPostController {

    private final CommunityPostService communityPostService;

    @GetMapping
    public ResponseEntity<ApiResponse<List<CommunityPostResponse>>> getAllPosts() {
        return ResponseEntity.ok(
                ApiResponse.<List<CommunityPostResponse>>builder()
                        .success(true)
                        .message("Lấy danh sách bài đăng cộng đồng thành công")
                        .data(communityPostService.getAllPostsForAdmin())
                        .build());
    }
}
