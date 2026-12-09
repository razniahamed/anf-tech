package com.anftech.bookstore.entity;

import jakarta.persistence.Entity;
import jakarta.persistence.Table;

@Entity
@Table(name = "grades")
public class Grade extends TaxonomyEntity {

    private String description;

    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }
}
