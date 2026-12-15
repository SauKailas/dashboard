package com.terminal.dashboardbackend.repository;

import com.terminal.dashboardbackend.domain.Company;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.List;

public interface CompanyRepository extends JpaRepository<Company, Long> {

    @Query("""
        SELECT c FROM Company c
        LEFT JOIN c.sector s
        WHERE (:q IS NULL OR :q = ''
               OR LOWER(c.name) LIKE LOWER(CONCAT('%', :q, '%'))
               OR LOWER(COALESCE(c.ticker, '')) LIKE LOWER(CONCAT('%', :q, '%'))
               OR LOWER(COALESCE(c.cin, '')) LIKE LOWER(CONCAT('%', :q, '%')))
          AND (:sector IS NULL OR :sector = '' OR LOWER(COALESCE(s.name, '')) = LOWER(:sector))
          AND (:type IS NULL OR :type = '' OR LOWER(COALESCE(c.companyType, '')) = LOWER(:type))
        """)
    List<Company> search(@Param("q") String q,
                         @Param("sector") String sector,
                         @Param("type") String type);

    List<Company> findBySectorIdAndIdNot(Long sectorId, Long excludeId);
}