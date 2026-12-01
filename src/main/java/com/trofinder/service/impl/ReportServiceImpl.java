package com.trofinder.service.impl;

import java.time.LocalDateTime;
import java.util.Arrays;
import java.util.List;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.trofinder.dto.request.ReportCreateRequest;
import com.trofinder.dto.request.ReportProcessRequest;
import com.trofinder.dto.response.ReportHistoryResponse;
import com.trofinder.dto.response.ReportResponse;
import com.trofinder.entity.CommunityPost;
import com.trofinder.entity.Report;
import com.trofinder.entity.ReportHistory;
import com.trofinder.entity.Room;
import com.trofinder.entity.User;
import com.trofinder.enums.PostStatus;
import com.trofinder.enums.PostType;
import com.trofinder.enums.ReportStatus;
import com.trofinder.enums.RoomStatus;
import com.trofinder.enums.UserStatus;
import com.trofinder.exception.BadRequestException;
import com.trofinder.exception.ResourceNotFoundException;
import com.trofinder.repository.CommunityPostRepository;
import com.trofinder.repository.ReportHistoryRepository;
import com.trofinder.repository.ReportRepository;
import com.trofinder.repository.RoomRepository;
import com.trofinder.repository.UserRepository;
import com.trofinder.service.interfaces.CurrentUserService;
import com.trofinder.service.interfaces.ReportService;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class ReportServiceImpl implements ReportService {

    private final ReportRepository reportRepository;
    private final ReportHistoryRepository reportHistoryRepository;
    private final RoomRepository roomRepository;
    private final UserRepository userRepository;
    private final CommunityPostRepository communityPostRepository;
    private final CurrentUserService currentUserService;

    @Override
    @Transactional
    public ReportResponse createReport(ReportCreateRequest request) {
        User currentUser = currentUserService.getCurrentUser();

        Room room = null;
        if (request.getRoomId() != null) {
            room = roomRepository.findByIdAndDeletedFalse(request.getRoomId())
                    .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy phòng để báo cáo."));
        }

        User reportedUser = null;
        if (request.getReportedUserId() != null) {
            reportedUser = userRepository.findById(request.getReportedUserId())
                    .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy chủ trọ để báo cáo."));
        } else if (room != null) {
            reportedUser = room.getOwner();
        }

        if (room == null && reportedUser == null) {
            throw new BadRequestException("Vui lòng chọn phòng hoặc chủ trọ cần báo cáo.");
        }

        String joinedImages = (request.getEvidenceImages() != null && !request.getEvidenceImages().isEmpty())
                ? String.join("\n", request.getEvidenceImages().stream().filter(s -> s != null && !s.isBlank()).toList())
                : null;

        Report report = Report.builder()
                .room(room)
                .reportedUser(reportedUser)
                .reporter(currentUser)
                .reason(request.getReason())
                .description(request.getDescription())
                .evidenceImages(joinedImages)
                .evidenceMessages(request.getEvidenceMessages())
                .status(ReportStatus.PENDING)
                .build();

        Report saved = reportRepository.save(report);
        return mapToReportResponse(saved);
    }

    @Override
    @Transactional(readOnly = true)
    public List<ReportResponse> getMyReports() {
        User currentUser = currentUserService.getCurrentUser();
        return reportRepository.findByReporterIdOrderByCreatedAtDesc(currentUser.getId())
                .stream()
                .map(this::mapToReportResponse)
                .toList();
    }

    @Override
    @Transactional(readOnly = true)
    public Page<ReportResponse> getAllReports(ReportStatus status, Pageable pageable) {
        if (status != null) {
            return reportRepository.findByStatusOrderByCreatedAtDesc(status, pageable)
                    .map(this::mapToReportResponse);
        }
        return reportRepository.findAllByOrderByCreatedAtDesc(pageable)
                .map(this::mapToReportResponse);
    }

    @Override
    @Transactional(readOnly = true)
    public ReportResponse getReportById(Long id) {
        Report report = reportRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy báo cáo."));
        return mapToReportResponse(report);
    }

    @Override
    @Transactional(readOnly = true)
    public List<ReportHistoryResponse> getReportHistories(Long reportId) {
        return reportHistoryRepository.findByReportIdOrderByProcessedAtDesc(reportId)
                .stream()
                .map(h -> ReportHistoryResponse.builder()
                        .id(h.getId())
                        .reportId(h.getReport().getId())
                        .adminId(h.getAdmin().getId())
                        .adminName(h.getAdmin().getFullName())
                        .action(h.getAction())
                        .note(h.getNote())
                        .processedAt(h.getProcessedAt())
                        .build())
                .toList();
    }

    @Override
    @Transactional
    public ReportResponse processReport(Long id, ReportProcessRequest request) {
        User admin = currentUserService.getCurrentUser();

        Report report = reportRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy báo cáo."));

        report.setStatus(request.getStatus());
        report.setAdminNote(request.getAdminNote());

        User reportedUser = report.getReportedUser();
        if (reportedUser == null && report.getRoom() != null) {
            reportedUser = report.getRoom().getOwner();
            report.setReportedUser(reportedUser);
        }

        if (request.getStatus() == ReportStatus.RESOLVED || request.getStatus() == ReportStatus.APPROVED) {
            report.setResolvedAt(LocalDateTime.now());

            // 1. Lock landlord account and hide all their rooms if requested
            if (request.isLockAccount() && reportedUser != null) {
                reportedUser.setStatus(UserStatus.BLOCKED);
                userRepository.save(reportedUser);

                List<Room> ownerRooms = roomRepository.findByOwnerIdAndDeletedFalse(reportedUser.getId());
                for (Room r : ownerRooms) {
                    r.setStatus(RoomStatus.HIDDEN);
                }
                roomRepository.saveAll(ownerRooms);
            } else if (request.getStatus() == ReportStatus.APPROVED && report.getRoom() != null) {
                Room room = report.getRoom();
                room.setStatus(RoomStatus.HIDDEN);
                roomRepository.save(room);
            }

            // 2. Publish warning alert to Community page so everyone is alerted
            if (request.isPublishWarning()) {
                String targetName = reportedUser != null ? reportedUser.getFullName() : "Chủ trọ vi phạm";
                String warningTitle = (request.getWarningTitle() != null && !request.getWarningTitle().isBlank())
                        ? request.getWarningTitle().trim()
                        : "Cảnh giác chủ trọ vi phạm: " + targetName;

                StringBuilder alertContent = new StringBuilder();
                alertContent.append("Quản trị viên đã xác minh báo cáo vi phạm đối với tài khoản ")
                        .append(targetName);
                if (reportedUser != null && reportedUser.getPhone() != null) {
                    alertContent.append(" (SĐT: ").append(reportedUser.getPhone()).append(")");
                }
                if (request.isLockAccount()) {
                    alertContent.append(" và đã KHÓA TÀI KHOẢN vĩnh viễn.");
                } else {
                    alertContent.append(".");
                }
                alertContent.append("\n\nNội dung vi phạm: ").append(report.getDescription());
                if (request.getAdminNote() != null && !request.getAdminNote().isBlank()) {
                    alertContent.append("\n\nKết luận từ Admin: ").append(request.getAdminNote().trim());
                }

                CommunityPost warningPost = CommunityPost.builder()
                        .author(admin)
                        .postType(PostType.SCAM_ALERT)
                        .title(warningTitle)
                        .content(alertContent.toString())
                        .areaLocation(report.getRoom() != null ? report.getRoom().getAddress() : null)
                        .contactPhone(reportedUser != null ? reportedUser.getPhone() : null)
                        .imageUrls(report.getEvidenceImages())
                        .evidenceMessages(report.getEvidenceMessages())
                        .reportedUser(reportedUser)
                        .reportId(report.getId())
                        .status(PostStatus.ACTIVE)
                        .build();

                communityPostRepository.save(warningPost);
            }
        }

        Report savedReport = reportRepository.save(report);

        ReportHistory history = ReportHistory.builder()
                .report(savedReport)
                .admin(admin)
                .action(request.getAction())
                .note(request.getAdminNote())
                .build();
        reportHistoryRepository.save(history);

        return mapToReportResponse(savedReport);
    }

    private ReportResponse mapToReportResponse(Report report) {
        User reported = report.getReportedUser();
        if (reported == null && report.getRoom() != null) {
            reported = report.getRoom().getOwner();
        }

        List<String> images = (report.getEvidenceImages() != null && !report.getEvidenceImages().isBlank())
                ? Arrays.stream(report.getEvidenceImages().split("\n"))
                        .map(String::trim)
                        .filter(s -> !s.isEmpty())
                        .toList()
                : List.of();

        return ReportResponse.builder()
                .id(report.getId())
                .roomId(report.getRoom() != null ? report.getRoom().getId() : null)
                .roomTitle(report.getRoom() != null ? report.getRoom().getTitle() : null)
                .reportedUserId(reported != null ? reported.getId() : null)
                .reportedUserName(reported != null ? reported.getFullName() : null)
                .reportedUserPhone(reported != null ? reported.getPhone() : null)
                .reportedUserStatus(reported != null && reported.getStatus() != null ? reported.getStatus().name() : null)
                .reporterId(report.getReporter().getId())
                .reporterName(report.getReporter().getFullName())
                .reason(report.getReason())
                .description(report.getDescription())
                .evidenceImages(images)
                .evidenceMessages(report.getEvidenceMessages())
                .adminNote(report.getAdminNote())
                .status(report.getStatus())
                .createdAt(report.getCreatedAt())
                .updatedAt(report.getUpdatedAt())
                .resolvedAt(report.getResolvedAt())
                .build();
    }
}
