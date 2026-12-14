package com.terminal.dashboardbackend.integrations;

import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;

import java.time.Duration;

@Component
public class ExternalApiClientFactory {

    public RestClient create(String baseUrl, String userAgent) {
        SimpleClientHttpRequestFactory factory = new SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(Duration.ofSeconds(5));
        factory.setReadTimeout(Duration.ofSeconds(8));

        RestClient.Builder builder = RestClient.builder()
            .baseUrl(baseUrl)
            .requestFactory(factory);

        if (userAgent != null && !userAgent.isBlank()) {
            builder.defaultHeader("User-Agent", userAgent);
        }

        return builder.build();
    }
}