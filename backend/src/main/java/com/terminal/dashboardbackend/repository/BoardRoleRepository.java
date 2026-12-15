package com.terminal.dashboardbackend.repository;

import com.terminal.dashboardbackend.domain.BoardRole;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface BoardRoleRepository extends JpaRepository<BoardRole, Long> {

    List<BoardRole> findByPersonIdAndCurrentRoleTrue(Long personId);
}