package com.terminal.dashboardbackend.integrations;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;

import java.time.Instant;

@Component
public class FileSureMcaClient implements ApiProviderClient {

    private final RestClient restClient;
    private final String apiKey;

    public FileSureMcaClient(
            RestClient.Builder restClientBuilder,
            @Value("${external-apis.filesure-mca.base-url}") String baseUrl,
            @Value("${external-apis.filesure-mca.api-key}") String apiKey) {
        this.restClient = restClientBuilder
                .baseUrl(baseUrl)
                .build();
        this.apiKey = apiKey;
    }

    @Override
    public String providerId() {
        return "filesure-mca";
    }

    @Override
    public ProbeResult probe() {
        if (apiKey == null || apiKey.isBlank()) {
            return new ProbeResult(providerId(), "MISSING_KEY", 0,
                    "Set FILESURE_MCA_API_KEY in environment/properties", Instant.now());
        }
        long start = System.currentTimeMillis();
        try {
            ResponseEntity<String> response = restClient.get()
                    .uri("/v1/companies/L74110KA2013PLC096530")
                    .header(HttpHeaders.AUTHORIZATION, "Bearer " + apiKey)
                    .retrieve()
                    .toEntity(String.class);
            long latency = System.currentTimeMillis() - start;

            return new ProbeResult(providerId(), "UP", latency,
                    "HTTP " + response.getStatusCode().value() + " from MCA CIN registry endpoint", Instant.now());
        } catch (Exception ex) {
            long latency = System.currentTimeMillis() - start;
            return new ProbeResult(providerId(), "DOWN", latency, ex.getMessage(), Instant.now());
        }
    }

    @Cacheable("mcaCompany")
    public String getCompanyMaster(String cin) {
        return restClient.get()
                .uri("/v1/companies/{cin}", cin)
                .header(HttpHeaders.AUTHORIZATION, "Bearer " + apiKey)
                .accept(MediaType.APPLICATION_JSON)
                .retrieve()
                .body(String.class);
    }

    @Cacheable("mcaCharges")
    public String getCompanyCharges(String cin) {
        return restClient.get()
                .uri("/v1/companies/{cin}/charges", cin)
                .header(HttpHeaders.AUTHORIZATION, "Bearer " + apiKey)
                .accept(MediaType.APPLICATION_JSON)
                .retrieve()
                .body(String.class);
    }

    @Cacheable("mcaFilings")
    public String getCompanyFilings(String cin) {
        return restClient.get()
                .uri("/v1/companies/{cin}/filings", cin)
                .header(HttpHeaders.AUTHORIZATION, "Bearer " + apiKey)
                .accept(MediaType.APPLICATION_JSON)
                .retrieve()
                .body(String.class);
    }
}