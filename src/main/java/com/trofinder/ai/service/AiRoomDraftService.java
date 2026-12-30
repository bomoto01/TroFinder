package com.trofinder.ai.service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.text.NumberFormat;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

import org.springframework.stereotype.Service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.trofinder.ai.client.AiClient;
import com.trofinder.ai.dto.AiRoomDraftRequest;
import com.trofinder.ai.dto.AiRoomDraftResponse;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Service
@RequiredArgsConstructor
@Slf4j
public class AiRoomDraftService {

    private final AiClient aiClient;
    private final ObjectMapper objectMapper;

    public AiRoomDraftResponse generateDraft(AiRoomDraftRequest request) {
        String mode = request.getMode() != null ? request.getMode().toUpperCase() : "AUTO_FILL";
        String rawText = request.getRawText() != null ? request.getRawText().trim() : "";

        AiRoomDraftResponse geminiResult = tryGenerateWithAiClient(request, mode, rawText);
        if (geminiResult != null) {
            return geminiResult;
        }

        return generateWithRuleBasedFallback(request, mode, rawText);
    }

    private AiRoomDraftResponse tryGenerateWithAiClient(AiRoomDraftRequest request, String mode, String rawText) {
        try {
            String systemPrompt = """
                    Bạn là trợ lý AI viết bài đăng cho thuê phòng trọ tại Việt Nam.
                    Hãy trả về DUY NHẤT một JSON object hợp lệ (không markdown, không giải thích) với các trường:
                    {
                      "title": "string (tiêu đề ngắn gọn, thu hút, 40-90 ký tự)",
                      "roomType": "BOARDING_HOUSE | MINI_APARTMENT | APARTMENT | WHOLE_HOUSE | HOMESTAY",
                      "area": number or null,
                      "price": number (VNĐ/tháng) or null,
                      "deposit": number (VNĐ) or null,
                      "electricPrice": number (VNĐ/kWh) or null,
                      "waterPrice": number (VNĐ) or null,
                      "address": "string (số nhà, ngõ, tên đường) or null",
                      "provinceName": "string (tên tỉnh/thành phố, vd: Hà Nội, Thái Bình, Hồ Chí Minh) or null",
                      "districtName": "string (tên quận/huyện, vd: Cầu Giấy, Ba Đình) or null",
                      "wardName": "string (tên phường/xã, vd: Dịch Vọng, Phúc Xá) or null",
                      "description": "string (mô tả chi tiết, rõ ràng, chia ý mạch lạc bằng tiếng Việt)"
                    }
                    """;

            String userMessage = "REWRITE".equals(mode)
                    ? String.format(
                            "Chế độ: VIẾT LẠI / SINH NỘI DUNG KHỚP PHÒNG.\n"
                                    + "Thông số hiện có: Loại phòng=%s, Diện tích=%s m2, Giá=%s đ, Cọc=%s đ, Điện=%s đ, Nước=%s đ, Địa chỉ=%s, Tiêu đề cũ=%s.\n"
                                    + "Mô tả gốc của chủ trọ: %s\n"
                                    + "Hãy giữ nguyên các thông số số học đúng thực tế và viết lại tiêu đề + mô tả thật chuyên nghiệp, thu hút người thuê.",
                            request.getRoomType(), request.getArea(), request.getPrice(), request.getDeposit(),
                            request.getElectricPrice(), request.getWaterPrice(), request.getAddress(),
                            request.getTitle(), !rawText.isEmpty() ? rawText : request.getDescription())
                    : "Chế độ: TỰ ĐỘNG TRÍCH XUẤT & VIẾT MÔ TẢ TỪ MÔ TẢ THÔ.\n"
                            + "Nội dung chủ trọ cung cấp:\n" + rawText;

            String aiText = aiClient.generateResponse(systemPrompt, userMessage);
            if (aiText == null || aiText.isBlank()) {
                return null;
            }

            String json = extractJsonObject(aiText);
            if (json == null) {
                return null;
            }

            JsonNode node = objectMapper.readTree(json);
            if (!node.has("description") && !node.has("title")) {
                return null;
            }

            BigDecimal aiPrice = decimalOrNull(node, "price");
            BigDecimal aiDeposit = decimalOrNull(node, "deposit");
            if (aiPrice != null) {
                if (aiDeposit == null) {
                    aiDeposit = aiPrice;
                } else if (aiDeposit.compareTo(BigDecimal.ZERO) > 0 && aiDeposit.compareTo(BigDecimal.valueOf(12)) <= 0) {
                    // Trường hợp AI trả về số tháng cọc (vd: 1 hoặc 2) thay vì VNĐ
                    aiDeposit = aiPrice.multiply(aiDeposit);
                }
            }

            return AiRoomDraftResponse.builder()
                    .title(textOrNull(node, "title"))
                    .roomType(normalizeRoomType(textOrNull(node, "roomType")))
                    .area(decimalOrNull(node, "area"))
                    .price(aiPrice)
                    .deposit(aiDeposit)
                    .electricPrice(decimalOrNull(node, "electricPrice"))
                    .waterPrice(decimalOrNull(node, "waterPrice"))
                    .address(textOrNull(node, "address"))
                    .provinceName(textOrNull(node, "provinceName"))
                    .districtName(textOrNull(node, "districtName"))
                    .wardName(textOrNull(node, "wardName"))
                    .description(textOrNull(node, "description"))
                    .modelProvider(aiClient.getProviderName())
                    .build();
        } catch (Exception e) {
            log.debug("AI JSON parsing fallback to rule-based: {}", e.getMessage());
            return null;
        }
    }

    private AiRoomDraftResponse generateWithRuleBasedFallback(AiRoomDraftRequest request, String mode, String rawText) {
        String source = !rawText.isEmpty()
                ? rawText
                : (request.getDescription() != null ? request.getDescription() : "");
        String lower = source.toLowerCase(Locale.ROOT);

        String roomType = "REWRITE".equals(mode) && request.getRoomType() != null
                ? request.getRoomType()
                : detectRoomType(lower);

        BigDecimal area = "REWRITE".equals(mode) && request.getArea() != null
                ? request.getArea()
                : extractArea(lower);

        BigDecimal price = "REWRITE".equals(mode) && request.getPrice() != null
                ? request.getPrice()
                : extractPrice(lower);

        BigDecimal deposit = "REWRITE".equals(mode) && request.getDeposit() != null
                ? request.getDeposit()
                : extractDeposit(lower, price);
        if (deposit == null && price != null) {
            deposit = price;
        }

        BigDecimal electricPrice = "REWRITE".equals(mode) && request.getElectricPrice() != null
                ? request.getElectricPrice()
                : extractUtilityPrice(lower, "điện|dien");

        BigDecimal waterPrice = "REWRITE".equals(mode) && request.getWaterPrice() != null
                ? request.getWaterPrice()
                : extractUtilityPrice(lower, "nước|nuoc");

        String address = "REWRITE".equals(mode) && request.getAddress() != null && !request.getAddress().isBlank()
                ? request.getAddress()
                : extractAddress(source);

        String typeLabel = switch (roomType) {
            case "MINI_APARTMENT" -> "Chung cư mini";
            case "APARTMENT" -> "Căn hộ chung cư";
            case "WHOLE_HOUSE" -> "Nhà nguyên căn";
            case "HOMESTAY" -> "Homestay";
            default -> "Phòng trọ";
        };

        List<String> highlights = extractHighlights(lower);
        String title = buildTitle(typeLabel, area, address, highlights, request.getTitle(), mode);
        String description = buildDescription(typeLabel, area, price, deposit, electricPrice, waterPrice, address, highlights, source);

        return AiRoomDraftResponse.builder()
                .title(title)
                .roomType(roomType)
                .area(area)
                .price(price)
                .deposit(deposit)
                .electricPrice(electricPrice)
                .waterPrice(waterPrice)
                .address(address)
                .provinceName(extractAdminUnit(source, "(?:tp\\.?|thành phố|tỉnh)\\s+([^,.\\n]{2,30})"))
                .districtName(extractAdminUnit(source, "(?:quận|huyện|thị xã|q\\.)\\s+([^,.\\n]{2,30})"))
                .wardName(extractAdminUnit(source, "(?:phường|xã|thị trấn|p\\.)\\s+([^,.\\n]{2,30})"))
                .description(description)
                .modelProvider("TroFinder Smart AI")
                .build();
    }

    private String detectRoomType(String lower) {
        if (lower.contains("chung cư mini") || lower.contains("ccmn")) return "MINI_APARTMENT";
        if (lower.contains("chung cư") || lower.contains("căn hộ")) return "APARTMENT";
        if (lower.contains("nguyên căn")) return "WHOLE_HOUSE";
        if (lower.contains("homestay") || lower.contains("ký túc") || lower.contains("ktx")) return "HOMESTAY";
        return "BOARDING_HOUSE";
    }

    private BigDecimal extractArea(String lower) {
        Matcher m = Pattern.compile("(\\d+(?:[.,]\\d+)?)\\s*(?:m2|m²|mét vuông|met vuong)").matcher(lower);
        if (m.find()) {
            return new BigDecimal(m.group(1).replace(',', '.'));
        }
        return null;
    }

    private BigDecimal extractPrice(String lower) {
        Matcher mMillion = Pattern.compile("(?:giá|thuê|phòng|:|\\s|^)(\\d+(?:[.,]\\d+)?)\\s*(?:tr|triệu|trieu)(?:/tháng)?").matcher(lower);
        if (mMillion.find()) {
            return new BigDecimal(mMillion.group(1).replace(',', '.'))
                    .multiply(BigDecimal.valueOf(1_000_000))
                    .setScale(0, RoundingMode.HALF_UP);
        }
        Matcher mFull = Pattern.compile("(\\d{6,8})\\s*(?:đ|vnd|vnđ)").matcher(lower);
        if (mFull.find()) {
            return new BigDecimal(mFull.group(1));
        }
        return null;
    }

    private BigDecimal extractDeposit(String lower, BigDecimal price) {
        Matcher mMonth = Pattern.compile("cọc\\s*(\\d+)\\s*tháng").matcher(lower);
        if (mMonth.find() && price != null) {
            return price.multiply(new BigDecimal(mMonth.group(1)));
        }
        Matcher mMillion = Pattern.compile("cọc\\s*(\\d+(?:[.,]\\d+)?)\\s*(?:tr|triệu|trieu)").matcher(lower);
        if (mMillion.find()) {
            return new BigDecimal(mMillion.group(1).replace(',', '.'))
                    .multiply(BigDecimal.valueOf(1_000_000))
                    .setScale(0, RoundingMode.HALF_UP);
        }
        return null;
    }

    private BigDecimal extractUtilityPrice(String lower, String keywordRegex) {
        Matcher m = Pattern.compile("(?:" + keywordRegex + ")\\s*[:\\-]?\\s*(\\d+(?:[.,]\\d+)?)\\s*(k|nghìn|ngàn|đ|vnd)?").matcher(lower);
        if (m.find()) {
            BigDecimal val = new BigDecimal(m.group(1).replace(',', '.'));
            String unit = m.group(2);
            if (unit != null && (unit.equals("k") || unit.startsWith("ngh"))) {
                return val.multiply(BigDecimal.valueOf(1000)).setScale(0, RoundingMode.HALF_UP);
            }
            if (val.compareTo(BigDecimal.valueOf(200)) < 0) {
                return val.multiply(BigDecimal.valueOf(1000)).setScale(0, RoundingMode.HALF_UP);
            }
            return val.setScale(0, RoundingMode.HALF_UP);
        }
        return null;
    }

    private String extractAddress(String source) {
        Matcher m = Pattern.compile("(?:địa chỉ|ở|tại)\\s*[:\\-]?\\s*([^,.\\n]{4,70})", Pattern.CASE_INSENSITIVE).matcher(source);
        if (m.find()) {
            return m.group(1).trim();
        }
        Matcher mStreet = Pattern.compile("((?:số|sn|ngõ|hẻm|đường|phố)\\s+[^,.\\n]{3,60})", Pattern.CASE_INSENSITIVE).matcher(source);
        if (mStreet.find()) {
            return mStreet.group(1).trim();
        }
        return null;
    }

    private String extractAdminUnit(String source, String regex) {
        Matcher m = Pattern.compile(regex, Pattern.CASE_INSENSITIVE).matcher(source);
        if (m.find()) {
            return m.group(1).trim();
        }
        return null;
    }

    private List<String> extractHighlights(String lower) {
        List<String> list = new ArrayList<>();
        if (lower.contains("khép kín")) list.add("khép kín");
        if (lower.contains("full đồ") || lower.contains("nội thất")) list.add("full nội thất");
        if (lower.contains("điều hòa") || lower.contains("máy lạnh")) list.add("điều hòa");
        if (lower.contains("nóng lạnh")) list.add("nóng lạnh");
        if (lower.contains("máy giặt")) list.add("máy giặt");
        if (lower.contains("ban công")) list.add("ban công thoáng mát");
        if (lower.contains("thang máy")) list.add("thang máy");
        if (lower.contains("vân tay") || lower.contains("an ninh")) list.add("an ninh khóa vân tay");
        if (lower.contains("không chung chủ") || lower.contains("tự do")) list.add("giờ giấc tự do, không chung chủ");
        return list;
    }

    private String buildTitle(
            String typeLabel,
            BigDecimal area,
            String address,
            List<String> highlights,
            String currentTitle,
            String mode) {
        StringBuilder sb = new StringBuilder(typeLabel);
        if (!highlights.isEmpty()) {
            sb.append(" ").append(String.join(", ", highlights.subList(0, Math.min(2, highlights.size()))));
        } else if ("REWRITE".equals(mode) && currentTitle != null && !currentTitle.isBlank()) {
            return currentTitle.trim() + (area != null ? " (" + area.stripTrailingZeros().toPlainString() + "m²)" : "");
        } else {
            sb.append(" sạch đẹp, thoáng mát");
        }
        if (area != null) {
            sb.append(" ").append(area.stripTrailingZeros().toPlainString()).append("m²");
        }
        if (address != null && !address.isBlank()) {
            sb.append(" tại ").append(address);
        }
        return sb.toString();
    }

    private String buildDescription(
            String typeLabel,
            BigDecimal area,
            BigDecimal price,
            BigDecimal deposit,
            BigDecimal electricPrice,
            BigDecimal waterPrice,
            String address,
            List<String> highlights,
            String rawSource) {
        NumberFormat nf = NumberFormat.getInstance(new Locale("vi", "VN"));
        StringBuilder sb = new StringBuilder();
        sb.append("Cho thuê ").append(typeLabel.toLowerCase(Locale.ROOT)).append(" sạch sẽ, vị trí thuận tiện đi lại");
        if (address != null && !address.isBlank()) {
            sb.append(" tại ").append(address);
        }
        sb.append(".\n\nThông tin chi tiết:");
        if (area != null) {
            sb.append("\n- Diện tích: ").append(area.stripTrailingZeros().toPlainString()).append(" m²");
        }
        if (price != null) {
            sb.append("\n- Giá thuê: ").append(nf.format(price)).append(" VNĐ/tháng");
        }
        if (deposit != null) {
            sb.append("\n- Tiền cọc: ").append(nf.format(deposit)).append(" VNĐ");
        }
        if (electricPrice != null) {
            sb.append("\n- Giá điện: ").append(nf.format(electricPrice)).append(" đ/kWh");
        }
        if (waterPrice != null) {
            sb.append("\n- Giá nước: ").append(nf.format(waterPrice)).append(" đ/m³ (hoặc tháng)");
        }
        if (!highlights.isEmpty()) {
            sb.append("\n\nTiện ích & ưu điểm nổi bật:");
            for (String h : highlights) {
                sb.append("\n• ").append(Character.toUpperCase(h.charAt(0))).append(h.substring(1));
            }
        }
        if (rawSource != null && !rawSource.isBlank()) {
            sb.append("\n\nGhi chú từ chủ trọ: ").append(rawSource.trim());
        }
        sb.append("\n\nLiên hệ trực tiếp hoặc đặt lịch hẹn xem phòng ngay trên TroFinder!");
        return sb.toString();
    }

    private String extractJsonObject(String text) {
        int start = text.indexOf('{');
        int end = text.lastIndexOf('}');
        if (start >= 0 && end > start) {
            return text.substring(start, end + 1);
        }
        return null;
    }

    private String textOrNull(JsonNode node, String field) {
        if (!node.has(field) || node.get(field).isNull()) return null;
        String val = node.get(field).asText();
        return val != null && !val.isBlank() ? val.trim() : null;
    }

    private BigDecimal decimalOrNull(JsonNode node, String field) {
        if (!node.has(field) || node.get(field).isNull()) return null;
        JsonNode val = node.get(field);
        if (val.isNumber()) {
            return val.decimalValue();
        }
        try {
            return new BigDecimal(val.asText().replaceAll("[^0-9.]", ""));
        } catch (Exception e) {
            return null;
        }
    }

    private String normalizeRoomType(String raw) {
        if (raw == null) return "BOARDING_HOUSE";
        return switch (raw.toUpperCase()) {
            case "MINI_APARTMENT", "APARTMENT", "WHOLE_HOUSE", "HOMESTAY", "BOARDING_HOUSE" -> raw.toUpperCase();
            default -> "BOARDING_HOUSE";
        };
    }
}
