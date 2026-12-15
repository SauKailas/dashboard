package com.terminal.dashboardbackend.integrations;

import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/mca/companies")
public class McaDataController {

    private final FileSureMcaClient client;

    public McaDataController(FileSureMcaClient client) {
        this.client = client;
    }

    @GetMapping(value = "/{cin}", produces = MediaType.APPLICATION_JSON_VALUE)
    public String company(@PathVariable String cin) {
        return client.getCompanyMaster(cin);
    }

    @GetMapping(value = "/{cin}/charges", produces = MediaType.APPLICATION_JSON_VALUE)
    public String charges(@PathVariable String cin) {
        return client.getCompanyCharges(cin);
    }

    @GetMapping(value = "/{cin}/filings", produces = MediaType.APPLICATION_JSON_VALUE)
    public String filings(@PathVariable String cin) {
        return client.getCompanyFilings(cin);
    }
}