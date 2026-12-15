package com.terminal.dashboardbackend.integrations;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;

import java.time.Instant;

@Component
public class FinEdgeClient implements ApiProviderClient {

    private final RestClient restClient;
    private final String apiKey;

    public FinEdgeClient(
            RestClient.Builder restClientBuilder,
            @Value("${external-apis.finedge.base-url}") String baseUrl,
            @Value("${external-apis.finedge.api-key}") String apiKey) {
        this.restClient = restClientBuilder
                .baseUrl(baseUrl)
                .build();
        this.apiKey = apiKey;
    }

    @Override
    public String providerId() {
        return "finedge";
    }

    @Override
    public ProbeResult probe() {
        if (apiKey == null || apiKey.isBlank()) {
            return new ProbeResult(providerId(), "MISSING_KEY", 0,
                    "Set FINEDGE_API_KEY in environment/properties", Instant.now());
        }
        long start = System.currentTimeMillis();
        try {
            ResponseEntity<String> response = restClient.get()
                    .uri("/api/v1/company/RELIANCE/financials?token={token}", apiKey)
                    .retrieve()
                    .toEntity(String.class);
            long latency = System.currentTimeMillis() - start;

            return new ProbeResult(providerId(), "UP", latency,
                    "HTTP " + response.getStatusCode().value() + " from FinEdge fundamentals endpoint", Instant.now());
        } catch (Exception ex) {
            long latency = System.currentTimeMillis() - start;
            return new ProbeResult(providerId(), "DOWN", latency, ex.getMessage(), Instant.now());
        }
    }

    @Cacheable("finEdgeProfile")
    public String getCompanyProfile(String symbol) {
        return restClient.get()
                .uri("/api/v1/company-profile/{symbol}?token={token}", symbol, apiKey)
                .accept(MediaType.APPLICATION_JSON)
                .retrieve()
                .body(String.class);
    }

    @Cacheable("finEdgeStatements")
    public String getFinancialStatements(String symbol) {
        return restClient.get()
                .uri("/api/v1/company/{symbol}/financials?token={token}", symbol, apiKey)
                .accept(MediaType.APPLICATION_JSON)
                .retrieve()
                .body(String.class);
    }
}