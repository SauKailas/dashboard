package com.terminal.dashboardbackend.integrations;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/health/apis")
public class ApiHealthController {

    private final Map<String, ApiProviderClient> clients;

    public ApiHealthController(List<ApiProviderClient> clientList) {
        this.clients = clientList.stream()
                .collect(Collectors.toMap(ApiProviderClient::providerId, Function.identity()));
    }

    @GetMapping
    public List<ProbeResult> probeAll() {
        return clients.values().stream()
                .map(ApiProviderClient::probe)
                .toList();
    }

    @GetMapping("/{provider}")
    public ProbeResult probeOne(@PathVariable String provider) {
        ApiProviderClient client = clients.get(provider);
        if (client == null) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Unknown Indian API provider: " + provider);
        }
        return client.probe();
    }
}