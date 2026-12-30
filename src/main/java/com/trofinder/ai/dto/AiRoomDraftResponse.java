package com.trofinder.ai.dto;

import java.math.BigDecimal;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class AiRoomDraftResponse {

    private String title;
    private String roomType;
    private BigDecimal area;
    private BigDecimal price;
    private BigDecimal deposit;
    private BigDecimal electricPrice;
    private BigDecimal waterPrice;
    private String address;
    private String provinceName;
    private String districtName;
    private String wardName;
    private String description;
    private String modelProvider;
}
