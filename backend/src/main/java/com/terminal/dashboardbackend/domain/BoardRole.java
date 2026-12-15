package com.terminal.dashboardbackend.domain;

import jakarta.persistence.*;
import java.time.LocalDate;

@Entity
@Table(name = "board_roles")
public class BoardRole {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(optional = false)
    @JoinColumn(name = "company_id")
    private Company company;

    @ManyToOne(optional = false)
    @JoinColumn(name = "person_id")
    private Person person;

    private String roleTitle;
    private boolean currentRole;
    private LocalDate appointedDate;

    public Long getId() { return id; }
    public Company getCompany() { return company; }
    public void setCompany(Company company) { this.company = company; }
    public Person getPerson() { return person; }
    public void setPerson(Person person) { this.person = person; }
    public String getRoleTitle() { return roleTitle; }
    public void setRoleTitle(String roleTitle) { this.roleTitle = roleTitle; }
    public boolean isCurrentRole() { return currentRole; }
    public void setCurrentRole(boolean currentRole) { this.currentRole = currentRole; }
    public LocalDate getAppointedDate() { return appointedDate; }
    public void setAppointedDate(LocalDate appointedDate) { this.appointedDate = appointedDate; }
}