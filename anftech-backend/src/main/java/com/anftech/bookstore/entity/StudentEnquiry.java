package com.anftech.bookstore.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import org.hibernate.annotations.CreationTimestamp;

import java.time.Instant;

/** Details left by a website visitor in the welcome popup (Requirement 01). */
@Entity
@Table(name = "student_enquiries")
public class StudentEnquiry {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "student_name", nullable = false, length = 100)
    private String studentName;

    @Column(name = "location", nullable = false, length = 100)
    private String location;

    /** Normalised +947XXXXXXXX. */
    @Column(name = "whatsapp_number", nullable = false, length = 20, unique = true)
    private String whatsappNumber;

    /** SHA-256 (hex) of the random token kept in the visitor's browser; never the token itself. */
    @Column(name = "visitor_token_hash", length = 64, unique = true)
    private String visitorTokenHash;

    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    /** Set only when a returning visitor edits their details. */
    @Column(name = "updated_at")
    private Instant updatedAt;

    public Long getId() { return id; }
    public String getStudentName() { return studentName; }
    public void setStudentName(String studentName) { this.studentName = studentName; }
    public String getLocation() { return location; }
    public void setLocation(String location) { this.location = location; }
    public String getWhatsappNumber() { return whatsappNumber; }
    public void setWhatsappNumber(String whatsappNumber) { this.whatsappNumber = whatsappNumber; }
    public String getVisitorTokenHash() { return visitorTokenHash; }
    public void setVisitorTokenHash(String visitorTokenHash) { this.visitorTokenHash = visitorTokenHash; }
    public Instant getCreatedAt() { return createdAt; }
    public Instant getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(Instant updatedAt) { this.updatedAt = updatedAt; }
}
