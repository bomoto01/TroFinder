package com.trofinder.service.interfaces;

import java.util.List;

import com.trofinder.dto.request.CommunityPostCreateRequest;
import com.trofinder.dto.response.CommunityPostResponse;
import com.trofinder.enums.PostStatus;
import com.trofinder.enums.PostType;

public interface CommunityPostService {

    List<CommunityPostResponse> getPosts(PostType type, String keyword);

    List<CommunityPostResponse> getAllPostsForAdmin();

    CommunityPostResponse getPostById(Long id);

    CommunityPostResponse createPost(CommunityPostCreateRequest request);

    CommunityPostResponse updateStatus(Long id, PostStatus status);

    void deletePost(Long id);
}
