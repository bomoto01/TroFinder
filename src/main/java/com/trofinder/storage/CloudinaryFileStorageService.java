package com.trofinder.storage;

import java.io.IOException;
import java.util.List;
import java.util.Map;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.annotation.Primary;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import com.cloudinary.Cloudinary;
import com.cloudinary.utils.ObjectUtils;
import com.trofinder.exception.BadRequestException;

import jakarta.annotation.PostConstruct;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

/**
 * Lưu trữ ảnh và video lên Cloudinary khi cloudinary.enabled=true.
 */
@Service
@Primary
@ConditionalOnProperty(name = "cloudinary.enabled", havingValue = "true", matchIfMissing = true)
@RequiredArgsConstructor
@Slf4j
public class CloudinaryFileStorageService implements FileStorageService {

    private static final Pattern CLOUDINARY_PUBLIC_ID_PATTERN =
            Pattern.compile("/(?:image|video|raw)/upload/(?:v\\d+/)?(.+?)(?:\\.[^./?]+)?(?:\\?.*)?$");

    private final LocalFileStorageService localFileStorageService;

    @Value("${cloudinary.cloud-name}")
    private String cloudName;

    @Value("${cloudinary.api-key}")
    private String apiKey;

    @Value("${cloudinary.api-secret}")
    private String apiSecret;

    private Cloudinary cloudinary;

    @PostConstruct
    void init() {
        this.cloudinary = new Cloudinary(ObjectUtils.asMap(
                "cloud_name", cloudName,
                "api_key", apiKey,
                "api_secret", apiSecret,
                "secure", true
        ));
    }

    @Override
    public List<String> storeRoomImages(Long roomId, List<MultipartFile> files) {
        if (files == null || files.isEmpty()) {
            return List.of();
        }
        String folder = "trofinder/rooms/" + roomId;
        return files.stream()
                .map(file -> uploadFile(file, folder, FileType.IMAGE))
                .toList();
    }

    @Override
    public List<String> storeGeneralImages(String folder, List<MultipartFile> files) {
        if (files == null || files.isEmpty()) {
            return List.of();
        }
        String targetFolder = "trofinder/" + folder;
        return files.stream()
                .map(file -> uploadFile(file, targetFolder, FileType.IMAGE))
                .toList();
    }

    @Override
    public String storeRoomVideo(Long roomId, MultipartFile file) {
        String folder = "trofinder/videos/" + roomId;
        return uploadFile(file, folder, FileType.VIDEO);
    }

    @Override
    public void delete(String fileUrl) {
        deleteByUrl(fileUrl, "image");
    }

    @Override
    public void deleteVideo(String fileUrl) {
        deleteByUrl(fileUrl, "video");
    }

    private String uploadFile(MultipartFile file, String folder, FileType fileType) {
        validate(file, fileType);
        String resourceType = fileType == FileType.VIDEO ? "video" : "image";
        try {
            Map<?, ?> result = cloudinary.uploader().upload(
                    file.getBytes(),
                    ObjectUtils.asMap(
                            "folder", folder,
                            "resource_type", resourceType,
                            "unique_filename", true
                    )
            );
            Object secureUrl = result.get("secure_url");
            if (secureUrl == null) {
                throw new RuntimeException("Cloudinary không trả về URL cho file.");
            }
            return secureUrl.toString();
        } catch (IOException e) {
            throw new RuntimeException("Không thể upload file lên Cloudinary.", e);
        }
    }

    private void deleteByUrl(String fileUrl, String resourceType) {
        if (fileUrl == null || fileUrl.isBlank()) {
            return;
        }
        if (fileUrl.startsWith("/uploads/")) {
            localFileStorageService.delete(fileUrl);
            return;
        }
        String publicId = extractPublicId(fileUrl);
        if (publicId == null) {
            return;
        }
        try {
            cloudinary.uploader().destroy(
                    publicId,
                    ObjectUtils.asMap("resource_type", resourceType)
            );
        } catch (IOException e) {
            log.warn("Không thể xóa file trên Cloudinary ({}): {}", publicId, e.getMessage());
        }
    }

    private String extractPublicId(String fileUrl) {
        Matcher matcher = CLOUDINARY_PUBLIC_ID_PATTERN.matcher(fileUrl);
        return matcher.find() ? matcher.group(1) : null;
    }

    private void validate(MultipartFile file, FileType fileType) {
        if (file == null || file.isEmpty()) {
            throw new BadRequestException("File rỗng.");
        }

        String contentType = file.getContentType();
        if (contentType == null) {
            throw new BadRequestException("Không xác định được loại file.");
        }

        switch (fileType) {
            case IMAGE -> {
                if (!contentType.startsWith("image/")) {
                    throw new BadRequestException("Chỉ cho phép upload ảnh.");
                }
            }
            case VIDEO -> {
                if (!List.of("video/mp4", "video/webm", "video/quicktime").contains(contentType)) {
                    throw new BadRequestException("Chỉ hỗ trợ MP4, WEBM hoặc MOV.");
                }
            }
        }
    }

    private enum FileType {
        IMAGE,
        VIDEO
    }
}
