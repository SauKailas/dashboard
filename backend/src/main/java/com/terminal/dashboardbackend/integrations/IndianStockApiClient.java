package com.terminal.dashboardbackend.integrations;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;

import java.time.Instant;

@Component
public class IndianStockApiClient implements ApiProviderClient {

    private final RestClient restClient;
    private final String apiKey;

    public IndianStockApiClient(
            RestClient.Builder restClientBuilder,
            @Value("${external-apis.indian-stock-api.base-url}") String baseUrl,
            @Value("${external-apis.indian-stock-api.api-key}") String apiKey) {
        this.restClient = restClientBuilder
                .baseUrl(baseUrl)
                .defaultHeader("Accept", "application/json")
                .build();
        this.apiKey = apiKey;
    }

    @Override
    public String providerId() {
        return "indian-stock-api";
    }

    @Override
    public ProbeResult probe() {
        if (apiKey == null || apiKey.isBlank()) {
            return new ProbeResult(providerId(), "MISSING_KEY", 0,
                    "Set INDIAN_STOCK_API_KEY in environment/properties", Instant.now());
        }
        long start = System.currentTimeMillis();
        try {
            ResponseEntity<String> response = restClient.get()
                    .uri("/stock?name=TCS")
                    .header("X-Api-Key", apiKey)
                    .retrieve()
                    .toEntity(String.class);
            long latency = System.currentTimeMillis() - start;

            return new ProbeResult(providerId(), "UP", latency,
                    "HTTP " + response.getStatusCode().value() + " from NSE/BSE stock endpoint", Instant.now());
        } catch (Exception ex) {
            long latency = System.currentTimeMillis() - start;
            return new ProbeResult(providerId(), "DOWN", latency, ex.getMessage(), Instant.now());
        }
    }

    @Cacheable("marketStock")
    public String getStockDetails(String name) {
        return restClient.get()
                .uri(uriBuilder -> uriBuilder.path("/stock").queryParam("name", name).build())
                .header("X-Api-Key", apiKey)
                .accept(MediaType.APPLICATION_JSON)
                .retrieve()
                .body(String.class);
    }

    @Cacheable("marketAnnouncements")
    public String getRecentAnnouncements() {
        return restClient.get()
                .uri("/recent_announcements")
                .header("X-Api-Key", apiKey)
                .accept(MediaType.APPLICATION_JSON)
                .retrieve()
                .body(String.class);
    }

    @Cacheable("marketShockers")
    public String getPriceShockers() {
        return restClient.get()
                .uri("/price_shockers")
                .header("X-Api-Key", apiKey)
                .accept(MediaType.APPLICATION_JSON)
                .retrieve()
                .body(String.class);
    }
}