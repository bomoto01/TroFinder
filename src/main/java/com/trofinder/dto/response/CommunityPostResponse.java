package com.trofinder.dto.response;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

import com.trofinder.enums.PostStatus;
import com.trofinder.enums.PostType;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class CommunityPostResponse {

    private Long id;
    private Long authorId;
    private String authorName;
    private String authorAvatar;
    private String authorRole;
    private PostType postType;
    private String title;
    private String content;
    private BigDecimal budget;
    private String areaLocation;
    private String preferredGender;
    private String contactPhone;
    private List<String> imageUrls;
    private String evidenceMessages;
    private Long reportedUserId;
    private String reportedUserName;
    private String reportedUserStatus;
    private Long reportId;
    private PostStatus status;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
}
