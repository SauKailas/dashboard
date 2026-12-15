package com.terminal.dashboardbackend.repository;

import com.terminal.dashboardbackend.domain.RelationshipEdge;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.Collection;
import java.util.List;
import java.util.Set;

public interface RelationshipEdgeRepository extends JpaRepository<RelationshipEdge, Long> {

    @Query("""
        SELECT e FROM RelationshipEdge e
        JOIN FETCH e.fromCompany
        JOIN FETCH e.toCompany
        LEFT JOIN FETCH e.evidences
        WHERE e.fromCompany.id IN :ids OR e.toCompany.id IN :ids
        """)
    List<RelationshipEdge> findIncidentEdges(@Param("ids") Collection<Long> companyIds);

    @Query("""
        SELECT DISTINCT e.toCompany.id FROM RelationshipEdge e
        WHERE e.fromCompany.id = :companyId AND e.direction = com.terminal.dashboardbackend.domain.EdgeDirection.OWNERSHIP
        UNION
        SELECT DISTINCT e.fromCompany.id FROM RelationshipEdge e
        WHERE e.toCompany.id = :companyId AND e.direction = com.terminal.dashboardbackend.domain.EdgeDirection.OWNERSHIP
        """)
    Set<Long> findOwnershipLinkedCompanyIds(@Param("companyId") Long companyId);
}