package com.terminal.dashboardbackend.domain;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "relationship_edges")
public class RelationshipEdge {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(optional = false)
    @JoinColumn(name = "from_company_id")
    private Company fromCompany;

    @ManyToOne(optional = false)
    @JoinColumn(name = "to_company_id")
    private Company toCompany;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private EdgeDirection direction;

    private String edgeType;
    private String product;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private VerificationStatus verificationStatus = VerificationStatus.VERIFIED;

    private Integer confidenceScore;
    private boolean foreignEdge;
    private BigDecimal stakePercent;
    private BigDecimal quantityValue;
    private String quantityUnit;
    private String quantityPeriod;
    private LocalDate validFrom;
    private LocalDate validTo;
    private String notes;

    @OneToMany(mappedBy = "edge", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<Evidence> evidences = new ArrayList<>();

    public Long getId() { return id; }
    public Company getFromCompany() { return fromCompany; }
    public void setFromCompany(Company fromCompany) { this.fromCompany = fromCompany; }
    public Company getToCompany() { return toCompany; }
    public void setToCompany(Company toCompany) { this.toCompany = toCompany; }
    public EdgeDirection getDirection() { return direction; }
    public void setDirection(EdgeDirection direction) { this.direction = direction; }
    public String getEdgeType() { return edgeType; }
    public void setEdgeType(String edgeType) { this.edgeType = edgeType; }
    public String getProduct() { return product; }
    public void setProduct(String product) { this.product = product; }
    public VerificationStatus getVerificationStatus() { return verificationStatus; }
    public void setVerificationStatus(VerificationStatus verificationStatus) { this.verificationStatus = verificationStatus; }
    public Integer getConfidenceScore() { return confidenceScore; }
    public void setConfidenceScore(Integer confidenceScore) { this.confidenceScore = confidenceScore; }
    public boolean isForeignEdge() { return foreignEdge; }
    public void setForeignEdge(boolean foreignEdge) { this.foreignEdge = foreignEdge; }
    public BigDecimal getStakePercent() { return stakePercent; }
    public void setStakePercent(BigDecimal stakePercent) { this.stakePercent = stakePercent; }
    public BigDecimal getQuantityValue() { return quantityValue; }
    public void setQuantityValue(BigDecimal quantityValue) { this.quantityValue = quantityValue; }
    public String getQuantityUnit() { return quantityUnit; }
    public void setQuantityUnit(String quantityUnit) { this.quantityUnit = quantityUnit; }
    public String getQuantityPeriod() { return quantityPeriod; }
    public void setQuantityPeriod(String quantityPeriod) { this.quantityPeriod = quantityPeriod; }
    public LocalDate getValidFrom() { return validFrom; }
    public void setValidFrom(LocalDate validFrom) { this.validFrom = validFrom; }
    public LocalDate getValidTo() { return validTo; }
    public void setValidTo(LocalDate validTo) { this.validTo = validTo; }
    public String getNotes() { return notes; }
    public void setNotes(String notes) { this.notes = notes; }
    public List<Evidence> getEvidences() { return evidences; }
}