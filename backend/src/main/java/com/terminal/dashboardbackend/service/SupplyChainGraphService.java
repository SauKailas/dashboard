package com.terminal.dashboardbackend.service;

import com.terminal.dashboardbackend.domain.*;
import com.terminal.dashboardbackend.repository.*;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.*;

@Service
@Transactional(readOnly = true)
public class SupplyChainGraphService {

    private final CompanyRepository companyRepository;
    private final RelationshipEdgeRepository edgeRepository;
    private final BoardRoleRepository boardRoleRepository;

    public SupplyChainGraphService(CompanyRepository companyRepository,
                                   RelationshipEdgeRepository edgeRepository,
                                   BoardRoleRepository boardRoleRepository) {
        this.companyRepository = companyRepository;
        this.edgeRepository = edgeRepository;
        this.boardRoleRepository = boardRoleRepository;
    }

    public record CompanySummaryDto(Long id, String name, String ticker, String cin, String isin,
                                    String companyType, String sector) {}

    public record BoardRoleDto(Long id, Long personId, String personName, String din,
                               String roleTitle, boolean currentRole, LocalDate appointedDate,
                               List<CompanySummaryDto> alsoServesAt) {}

    public record CompanyDetailDto(Long id, String name, String ticker, String cin, String isin,
                                   String companyType, String sector,
                                   List<CompanySummaryDto> peers,
                                   List<BoardRoleDto> boardRoles,
                                   List<CreditRating> creditRatings,
                                   List<MetricObservation> metrics) {}

    public record EvidenceDto(Long id, String sourceType, String title, String publisher,
                              String url, LocalDate publishedDate) {}

    public record EdgeDto(Long id, Long sourceId, Long targetId, EdgeDirection direction,
                          String edgeType, String product, VerificationStatus verificationStatus,
                          Integer confidenceScore, boolean isForeign, BigDecimal stakePercent,
                          BigDecimal quantityValue, String quantityUnit, String quantityPeriod,
                          LocalDate validFrom, LocalDate validTo, List<EvidenceDto> evidences) {}

    public record NetworkResponseDto(Long focusCompanyId, int hops,
                                     List<CompanySummaryDto> nodes, List<EdgeDto> edges) {}

    public List<CompanySummaryDto> listCompanies(String query, String sector, String type) {
        return companyRepository.search(query, sector, type).stream()
                .map(this::toSummary)
                .toList();
    }

    public CompanyDetailDto getCompanyProfile(Long companyId) {
        Company company = companyRepository.findById(companyId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Company not found: " + companyId));

        Set<Long> excludedPeerIds = new HashSet<>();
        excludedPeerIds.add(company.getId());
        if (company.getSector() != null) {
            excludedPeerIds.addAll(edgeRepository.findOwnershipLinkedCompanyIds(company.getId()));
        }

        List<CompanySummaryDto> peers = company.getSector() == null ? List.of() :
                companyRepository.findBySectorIdAndIdNot(company.getSector().getId(), company.getId()).stream()
                        .filter(peer -> !excludedPeerIds.contains(peer.getId()))
                        .map(this::toSummary)
                        .toList();

        List<BoardRoleDto> roles = company.getBoardRoles().stream().map(role -> {
            List<CompanySummaryDto> interlocks = boardRoleRepository
                    .findByPersonIdAndCurrentRoleTrue(role.getPerson().getId()).stream()
                    .map(BoardRole::getCompany)
                    .filter(other -> !other.getId().equals(company.getId()))
                    .distinct()
                    .map(this::toSummary)
                    .toList();
            return new BoardRoleDto(
                    role.getId(),
                    role.getPerson().getId(),
                    role.getPerson().getFullName(),
                    role.getPerson().getDin(),
                    role.getRoleTitle(),
                    role.isCurrentRole(),
                    role.getAppointedDate(),
                    interlocks
            );
        }).toList();

        return new CompanyDetailDto(
                company.getId(),
                company.getName(),
                company.getTicker(),
                company.getCin(),
                company.getIsin(),
                company.getCompanyType(),
                company.getSector() != null ? company.getSector().getName() : null,
                peers,
                roles,
                company.getCreditRatings(),
                company.getMetrics()
        );
    }

    public NetworkResponseDto traverseNetwork(Long startCompanyId, int hops) {
        int maxHops = Math.max(1, Math.min(hops, 4));
        Company root = companyRepository.findById(startCompanyId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Company not found: " + startCompanyId));

        Map<Long, Company> visitedNodes = new LinkedHashMap<>();
        visitedNodes.put(root.getId(), root);

        Set<Long> currentFrontier = new LinkedHashSet<>(Set.of(root.getId()));
        Map<Long, RelationshipEdge> collectedEdges = new LinkedHashMap<>();

        for (int depth = 0; depth < maxHops && !currentFrontier.isEmpty(); depth++) {
            List<RelationshipEdge> incident = edgeRepository.findIncidentEdges(currentFrontier);
            Set<Long> nextFrontier = new LinkedHashSet<>();

            for (RelationshipEdge edge : incident) {
                collectedEdges.putIfAbsent(edge.getId(), edge);
                Company from = edge.getFromCompany();
                Company to = edge.getToCompany();

                if (visitedNodes.putIfAbsent(from.getId(), from) == null) {
                    nextFrontier.add(from.getId());
                }
                if (visitedNodes.putIfAbsent(to.getId(), to) == null) {
                    nextFrontier.add(to.getId());
                }
            }
            currentFrontier = nextFrontier;
        }

        List<CompanySummaryDto> nodeDtos = visitedNodes.values().stream()
                .map(this::toSummary)
                .toList();

        List<EdgeDto> edgeDtos = collectedEdges.values().stream()
                .map(e -> new EdgeDto(
                        e.getId(),
                        e.getFromCompany().getId(),
                        e.getToCompany().getId(),
                        e.getDirection(),
                        e.getEdgeType(),
                        e.getProduct(),
                        e.getVerificationStatus(),
                        e.getConfidenceScore(),
                        e.isForeignEdge(),
                        e.getStakePercent(),
                        e.getQuantityValue(),
                        e.getQuantityUnit(),
                        e.getQuantityPeriod(),
                        e.getValidFrom(),
                        e.getValidTo(),
                        e.getEvidences().stream()
                                .map(ev -> new EvidenceDto(ev.getId(), ev.getSourceType(),
                                        ev.getTitle(), ev.getPublisher(), ev.getUrl(), ev.getPublishedDate()))
                                .toList()
                ))
                .toList();

        return new NetworkResponseDto(root.getId(), maxHops, nodeDtos, edgeDtos);
    }

    private CompanySummaryDto toSummary(Company c) {
        return new CompanySummaryDto(
                c.getId(), c.getName(), c.getTicker(), c.getCin(), c.getIsin(),
                c.getCompanyType(), c.getSector() != null ? c.getSector().getName() : null
        );
    }
}