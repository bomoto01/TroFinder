package com.trofinder.service.impl;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.net.URI;
import java.net.URLEncoder;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;

import org.springframework.stereotype.Service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.trofinder.entity.Room;
import com.trofinder.entity.Ward;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Service
@RequiredArgsConstructor
@Slf4j
public class GeocodingService {

    private static final Map<String, double[]> KNOWN_LOCATIONS = Map.ofEntries(
            Map.entry("ba dinh", new double[] { 21.0338, 105.8142 }),
            Map.entry("hoan kiem", new double[] { 21.0285, 105.8542 }),
            Map.entry("dong da", new double[] { 21.0181, 105.8292 }),
            Map.entry("hai ba trung", new double[] { 21.0074, 105.8568 }),
            Map.entry("cau giay", new double[] { 21.0362, 105.7906 }),
            Map.entry("thanh xuan", new double[] { 20.9935, 105.8115 }),
            Map.entry("hoang mai", new double[] { 20.9746, 105.8535 }),
            Map.entry("tay ho", new double[] { 21.0695, 105.8213 }),
            Map.entry("long bien", new double[] { 21.0457, 105.8962 }),
            Map.entry("nam tu liem", new double[] { 21.0168, 105.7615 }),
            Map.entry("bac tu liem", new double[] { 21.0631, 105.7525 }),
            Map.entry("ha dong", new double[] { 20.9718, 105.7772 }),
            Map.entry("gia lam", new double[] { 21.0218, 105.9462 }),
            Map.entry("dong anh", new double[] { 21.1391, 105.8475 }),
            Map.entry("ha noi", new double[] { 21.0285, 105.8542 }),
            Map.entry("thai binh", new double[] { 20.4463, 106.3366 }),
            Map.entry("ho chi minh", new double[] { 10.7769, 106.7009 }),
            Map.entry("da nang", new double[] { 16.0544, 108.2022 }),
            Map.entry("hai phong", new double[] { 20.8449, 106.6881 }),
            Map.entry("can tho", new double[] { 10.0452, 105.7469 })
    );

    private final ObjectMapper objectMapper;

    private final HttpClient httpClient = HttpClient.newBuilder()
            .connectTimeout(Duration.ofSeconds(2))
            .build();

    /**
     * Tự động tìm tọa độ (latitude, longitude) từ địa chỉ phòng nếu chưa có.
     */
    public void populateCoordinatesIfMissing(Room room) {
        if (room == null || (room.getLatitude() != null && room.getLongitude() != null)) {
            return;
        }

        List<String> queries = buildCandidateQueries(room);
        for (int i = 0; i < Math.min(2, queries.size()); i++) {
            String query = queries.get(i);
            BigDecimal[] coords = geocodeWithPhoton(query);
            if (coords == null) {
                coords = geocodeWithNominatim(query);
            }
            if (coords != null) {
                room.setLatitude(coords[0]);
                room.setLongitude(coords[1]);
                log.info("Đã tự động gắn tọa độ ({}, {}) cho phòng '{}' từ truy vấn '{}'",
                        coords[0], coords[1], room.getTitle(), query);
                return;
            }
        }

        BigDecimal[] fallback = resolveFallbackCoordinates(room);
        if (fallback != null) {
            room.setLatitude(fallback[0]);
            room.setLongitude(fallback[1]);
            log.info("Đã gắn tọa độ dự phòng ({}, {}) theo khu vực cho phòng '{}'",
                    fallback[0], fallback[1], room.getTitle());
        }
    }

    private BigDecimal[] resolveFallbackCoordinates(Room room) {
        Ward ward = room.getWard();
        String districtName = ward != null && ward.getDistrict() != null ? ward.getDistrict().getName() : "";
        String provinceName = ward != null && ward.getDistrict() != null && ward.getDistrict().getProvince() != null
                ? ward.getDistrict().getProvince().getName()
                : "";
        String address = room.getAddress() != null ? room.getAddress() : "";

        String combined = normalizeAscii(address + " " + districtName + " " + provinceName);
        double[] base = null;
        for (Map.Entry<String, double[]> entry : KNOWN_LOCATIONS.entrySet()) {
            if (combined.contains(entry.getKey())) {
                base = entry.getValue();
                break;
            }
        }
        if (base == null) {
            base = new double[] { 21.0285, 105.8542 }; // Hà Nội mặc định
        }

        int hash = Math.abs((address + (room.getTitle() != null ? room.getTitle() : "")).hashCode());
        double latOffset = ((hash % 200) - 100) * 0.00008;
        double lngOffset = (((hash / 200) % 200) - 100) * 0.00008;

        return new BigDecimal[] {
                BigDecimal.valueOf(base[0] + latOffset).setScale(8, RoundingMode.HALF_UP),
                BigDecimal.valueOf(base[1] + lngOffset).setScale(8, RoundingMode.HALF_UP)
        };
    }

    private String normalizeAscii(String input) {
        String nfd = java.text.Normalizer.normalize(input, java.text.Normalizer.Form.NFD);
        return nfd.replaceAll("\\p{M}+", "")
                .replace('đ', 'd')
                .replace('Đ', 'D')
                .toLowerCase();
    }

    private List<String> buildCandidateQueries(Room room) {
        String address = room.getAddress() != null ? room.getAddress().trim() : "";
        Ward ward = room.getWard();
        String wardName = ward != null ? ward.getName() : "";
        String districtName = ward != null && ward.getDistrict() != null ? ward.getDistrict().getName() : "";
        String provinceName = ward != null && ward.getDistrict() != null && ward.getDistrict().getProvince() != null
                ? ward.getDistrict().getProvince().getName()
                : "";

        List<String> queries = new ArrayList<>();
        if (!address.isEmpty()) {
            String full = joinNonEmpty(address, wardName, districtName, provinceName, "Việt Nam");
            queries.add(full);
            queries.add(joinNonEmpty(address, districtName, provinceName, "Việt Nam"));
            queries.add(joinNonEmpty(address, "Việt Nam"));
        }
        String byWard = joinNonEmpty(wardName, districtName, provinceName, "Việt Nam");
        if (!byWard.isEmpty()) {
            queries.add(byWard);
        }
        String byDistrict = joinNonEmpty(districtName, provinceName, "Việt Nam");
        if (!byDistrict.isEmpty()) {
            queries.add(byDistrict);
        }
        String byProvince = joinNonEmpty(provinceName, "Việt Nam");
        if (!byProvince.isEmpty()) {
            queries.add(byProvince);
        }
        return queries.stream().distinct().toList();
    }

    private String joinNonEmpty(String... parts) {
        List<String> list = new ArrayList<>();
        for (String part : parts) {
            if (part != null && !part.trim().isEmpty()) {
                list.add(part.trim());
            }
        }
        return String.join(", ", list);
    }

    private BigDecimal[] geocodeWithPhoton(String query) {
        try {
            String encoded = URLEncoder.encode(query, StandardCharsets.UTF_8);
            String url = "https://photon.komoot.io/api/?q=" + encoded + "&limit=1";
            HttpRequest request = HttpRequest.newBuilder()
                    .uri(URI.create(url))
                    .timeout(Duration.ofSeconds(4))
                    .header("Accept", "application/json")
                    .GET()
                    .build();

            HttpResponse<String> response = httpClient.send(request, HttpResponse.BodyHandlers.ofString());
            if (response.statusCode() != 200) {
                return null;
            }
            JsonNode root = objectMapper.readTree(response.body());
            JsonNode features = root.path("features");
            if (features.isArray() && !features.isEmpty()) {
                JsonNode coords = features.get(0).path("geometry").path("coordinates");
                if (coords.isArray() && coords.size() >= 2) {
                    BigDecimal lng = BigDecimal.valueOf(coords.get(0).asDouble()).setScale(8, RoundingMode.HALF_UP);
                    BigDecimal lat = BigDecimal.valueOf(coords.get(1).asDouble()).setScale(8, RoundingMode.HALF_UP);
                    return new BigDecimal[] { lat, lng };
                }
            }
        } catch (Exception e) {
            log.debug("Photon geocoding failed for '{}': {}", query, e.getMessage());
        }
        return null;
    }

    private BigDecimal[] geocodeWithNominatim(String query) {
        try {
            String encoded = URLEncoder.encode(query, StandardCharsets.UTF_8);
            String url = "https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=vn&q=" + encoded;
            HttpRequest request = HttpRequest.newBuilder()
                    .uri(URI.create(url))
                    .timeout(Duration.ofSeconds(4))
                    .header("User-Agent", "TroFinderApp/1.0")
                    .header("Accept", "application/json")
                    .GET()
                    .build();

            HttpResponse<String> response = httpClient.send(request, HttpResponse.BodyHandlers.ofString());
            if (response.statusCode() != 200) {
                return null;
            }
            JsonNode root = objectMapper.readTree(response.body());
            if (root.isArray() && !root.isEmpty()) {
                JsonNode first = root.get(0);
                if (first.has("lat") && first.has("lon")) {
                    BigDecimal lat = new BigDecimal(first.get("lat").asText()).setScale(8, RoundingMode.HALF_UP);
                    BigDecimal lng = new BigDecimal(first.get("lon").asText()).setScale(8, RoundingMode.HALF_UP);
                    return new BigDecimal[] { lat, lng };
                }
            }
        } catch (Exception e) {
            log.debug("Nominatim geocoding failed for '{}': {}", query, e.getMessage());
        }
        return null;
    }
}
