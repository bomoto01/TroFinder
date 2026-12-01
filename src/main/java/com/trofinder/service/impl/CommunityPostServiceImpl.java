package com.trofinder.service.impl;

import java.util.Arrays;
import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.trofinder.dto.request.CommunityPostCreateRequest;
import com.trofinder.dto.response.CommunityPostResponse;
import com.trofinder.entity.CommunityPost;
import com.trofinder.entity.User;
import com.trofinder.enums.PostStatus;
import com.trofinder.enums.PostType;
import com.trofinder.exception.ForbiddenException;
import com.trofinder.exception.ResourceNotFoundException;
import com.trofinder.repository.CommunityPostRepository;
import com.trofinder.service.interfaces.CommunityPostService;
import com.trofinder.service.interfaces.CurrentUserService;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class CommunityPostServiceImpl implements CommunityPostService {

    private final CommunityPostRepository communityPostRepository;
    private final CurrentUserService currentUserService;

    @Override
    @Transactional(readOnly = true)
    public List<CommunityPostResponse> getPosts(PostType type, String keyword) {
        return communityPostRepository.searchPosts(type, keyword)
                .stream()
                .map(this::mapToResponse)
                .toList();
    }

    @Override
    @Transactional(readOnly = true)
    public List<CommunityPostResponse> getAllPostsForAdmin() {
        return communityPostRepository.findAllForAdmin()
                .stream()
                .map(this::mapToResponse)
                .toList();
    }

    @Override
    @Transactional(readOnly = true)
    public CommunityPostResponse getPostById(Long id) {
        CommunityPost post = communityPostRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy bài đăng."));
        return mapToResponse(post);
    }

    @Override
    @Transactional
    public CommunityPostResponse createPost(CommunityPostCreateRequest request) {
        User currentUser = currentUserService.getCurrentUser();
        String roleName = currentUser.getRole() != null ? currentUser.getRole().getName() : "";

        PostType type = request.getPostType() != null ? request.getPostType() : PostType.ROOMMATE;
        if (type == PostType.SCAM_ALERT && !"ADMIN".equalsIgnoreCase(roleName)) {
            throw new ForbiddenException("Chỉ quản trị viên mới có quyền đăng bài cảnh giác vi phạm.");
        }

        String joinedImages = (request.getImageUrls() != null && !request.getImageUrls().isEmpty())
                ? String.join("\n", request.getImageUrls().stream().filter(s -> s != null && !s.isBlank()).toList())
                : null;

        CommunityPost post = CommunityPost.builder()
                .author(currentUser)
                .postType(type)
                .title(request.getTitle().trim())
                .content(request.getContent().trim())
                .budget(request.getBudget())
                .areaLocation(request.getAreaLocation() != null ? request.getAreaLocation().trim() : null)
                .preferredGender(request.getPreferredGender() != null ? request.getPreferredGender() : "ALL")
                .contactPhone(request.getContactPhone() != null && !request.getContactPhone().isBlank()
                        ? request.getContactPhone().trim()
                        : currentUser.getPhone())
                .imageUrls(joinedImages)
                .evidenceMessages(request.getEvidenceMessages())
                .status(PostStatus.ACTIVE)
                .build();

        return mapToResponse(communityPostRepository.save(post));
    }

    @Override
    @Transactional
    public CommunityPostResponse updateStatus(Long id, PostStatus status) {
        User currentUser = currentUserService.getCurrentUser();
        CommunityPost post = communityPostRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy bài đăng."));

        String roleName = currentUser.getRole() != null ? currentUser.getRole().getName() : "";
        boolean isAdmin = "ADMIN".equalsIgnoreCase(roleName);
        if (!isAdmin && !post.getAuthor().getId().equals(currentUser.getId())) {
            throw new ForbiddenException("Bạn không có quyền cập nhật bài đăng này.");
        }

        post.setStatus(status);
        return mapToResponse(communityPostRepository.save(post));
    }

    @Override
    @Transactional
    public void deletePost(Long id) {
        User currentUser = currentUserService.getCurrentUser();
        CommunityPost post = communityPostRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy bài đăng."));

        String roleName = currentUser.getRole() != null ? currentUser.getRole().getName() : "";
        boolean isAdmin = "ADMIN".equalsIgnoreCase(roleName);
        if (!isAdmin && !post.getAuthor().getId().equals(currentUser.getId())) {
            throw new ForbiddenException("Bạn không có quyền xóa bài đăng này.");
        }

        communityPostRepository.delete(post);
    }

    private CommunityPostResponse mapToResponse(CommunityPost post) {
        List<String> images = (post.getImageUrls() != null && !post.getImageUrls().isBlank())
                ? Arrays.stream(post.getImageUrls().split("\n"))
                        .map(String::trim)
                        .filter(s -> !s.isEmpty())
                        .toList()
                : List.of();

        return CommunityPostResponse.builder()
                .id(post.getId())
                .authorId(post.getAuthor().getId())
                .authorName(post.getAuthor().getFullName())
                .authorAvatar(post.getAuthor().getAvatar())
                .authorRole(post.getAuthor().getRole() != null ? post.getAuthor().getRole().getName() : null)
                .postType(post.getPostType())
                .title(post.getTitle())
                .content(post.getContent())
                .budget(post.getBudget())
                .areaLocation(post.getAreaLocation())
                .preferredGender(post.getPreferredGender())
                .contactPhone(post.getContactPhone())
                .imageUrls(images)
                .evidenceMessages(post.getEvidenceMessages())
                .reportedUserId(post.getReportedUser() != null ? post.getReportedUser().getId() : null)
                .reportedUserName(post.getReportedUser() != null ? post.getReportedUser().getFullName() : null)
                .reportedUserStatus(post.getReportedUser() != null && post.getReportedUser().getStatus() != null
                        ? post.getReportedUser().getStatus().name()
                        : null)
                .reportId(post.getReportId())
                .status(post.getStatus())
                .createdAt(post.getCreatedAt())
                .updatedAt(post.getUpdatedAt())
                .build();
    }
}
