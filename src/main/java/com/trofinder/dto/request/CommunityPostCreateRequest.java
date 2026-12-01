package com.trofinder.dto.request;

import java.math.BigDecimal;
import java.util.List;

import com.trofinder.enums.PostType;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Data;

@Data
public class CommunityPostCreateRequest {

    private PostType postType = PostType.ROOMMATE;

    @NotBlank(message = "Tiêu đề bài đăng không được để trống")
    @Size(max = 255, message = "Tiêu đề tối đa 255 ký tự")
    private String title;

    @NotBlank(message = "Nội dung bài đăng không được để trống")
    private String content;

    private BigDecimal budget;

    private String areaLocation;

    private String preferredGender = "ALL";

    private String contactPhone;

    private List<String> imageUrls;

    private String evidenceMessages;
}
