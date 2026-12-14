package com.terminal.dashboardbackend.integrations;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.Instant;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class ProbeResult {
    private String provider;
    private String status;
    private long latencyMs;
    private String detail;
    private Instant checkedAt;
}