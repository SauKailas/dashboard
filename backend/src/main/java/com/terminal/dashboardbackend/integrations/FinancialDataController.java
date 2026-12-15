package com.terminal.dashboardbackend.integrations;

import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/financials")
public class FinancialDataController {

    private final FinEdgeClient client;

    public FinancialDataController(FinEdgeClient client) {
        this.client = client;
    }

    @GetMapping(value = "/profile/{symbol}", produces = MediaType.APPLICATION_JSON_VALUE)
    public String profile(@PathVariable String symbol) {
        return client.getCompanyProfile(symbol);
    }

    @GetMapping(value = "/{symbol}/statements", produces = MediaType.APPLICATION_JSON_VALUE)
    public String statements(@PathVariable String symbol) {
        return client.getFinancialStatements(symbol);
    }
}