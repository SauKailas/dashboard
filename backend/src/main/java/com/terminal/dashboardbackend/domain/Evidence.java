package com.terminal.dashboardbackend.domain;

import jakarta.persistence.*;
import java.time.LocalDate;

@Entity
@Table(name = "evidences")
public class Evidence {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(optional = false)
    @JoinColumn(name = "edge_id")
    private RelationshipEdge edge;

    private String sourceType;
    private String title;
    private String publisher;
    private String url;
    private LocalDate publishedDate;

    public Long getId() { return id; }
    public RelationshipEdge getEdge() { return edge; }
    public void setEdge(RelationshipEdge edge) { this.edge = edge; }
    public String getSourceType() { return sourceType; }
    public void setSourceType(String sourceType) { this.sourceType = sourceType; }
    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }
    public String getPublisher() { return publisher; }
    public void setPublisher(String publisher) { this.publisher = publisher; }
    public String getUrl() { return url; }
    public void setUrl(String url) { this.url = url; }
    public LocalDate getPublishedDate() { return publishedDate; }
    public void setPublishedDate(LocalDate publishedDate) { this.publishedDate = publishedDate; }
}