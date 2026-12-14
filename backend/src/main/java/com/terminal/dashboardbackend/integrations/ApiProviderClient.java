package com.terminal.dashboardbackend.integrations;

public interface ApiProviderClient {
    String providerId();
    ProbeResult probe();
}