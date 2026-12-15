package com.terminal.dashboardbackend.service;

import org.springframework.web.bind.annotation.*;
import java.util.List;

@RestController
@RequestMapping("/api/companies")
public class CompanyGraphController {

    private final SupplyChainGraphService graphService;

    public CompanyGraphController(SupplyChainGraphService graphService) {
        this.graphService = graphService;
    }

    @GetMapping
    public List<SupplyChainGraphService.CompanySummaryDto> list(
            @RequestParam(required = false) String q,
            @RequestParam(required = false) String sector,
            @RequestParam(required = false) String type) {
        return graphService.listCompanies(q, sector, type);
    }

    @GetMapping("/{id}")
    public SupplyChainGraphService.CompanyDetailDto detail(@PathVariable Long id) {
        return graphService.getCompanyProfile(id);
    }

    @GetMapping("/{id}/network")
    public SupplyChainGraphService.NetworkResponseDto network(
            @PathVariable Long id,
            @RequestParam(defaultValue = "2") int hops) {
        return graphService.traverseNetwork(id, hops);
    }
}