package com.terminal.dashboardbackend.integrations;

import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/market")
public class MarketDataController {

    private final IndianStockApiClient client;

    public MarketDataController(IndianStockApiClient client) {
        this.client = client;
    }

    @GetMapping(value = "/stock", produces = MediaType.APPLICATION_JSON_VALUE)
    public String stock(@RequestParam String name) {
        return client.getStockDetails(name);
    }

    @GetMapping(value = "/announcements", produces = MediaType.APPLICATION_JSON_VALUE)
    public String announcements() {
        return client.getRecentAnnouncements();
    }

    @GetMapping(value = "/price-shockers", produces = MediaType.APPLICATION_JSON_VALUE)
    public String priceShockers() {
        return client.getPriceShockers();
    }
}