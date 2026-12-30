package com.trofinder.ai.dto;

import java.math.BigDecimal;

import lombok.Data;

@Data
public class AiRoomDraftRequest {

    /**
     * AUTO_FILL: trích xuất thông số + viết mô tả từ đoạn text thô.
     * REWRITE: viết lại / sinh mới tiêu đề và mô tả khớp với thông số phòng hiện tại.
     */
    private String mode = "AUTO_FILL";

    private String rawText;
    private String title;
    private String roomType;
    private BigDecimal area;
    private BigDecimal price;
    private BigDecimal deposit;
    private BigDecimal electricPrice;
    private BigDecimal waterPrice;
    private String address;
    private String description;
}
