package com.anftech.bookstore.entity;

import jakarta.persistence.Entity;
import jakarta.persistence.Table;

@Entity
@Table(name = "terms")
public class Term extends TaxonomyEntity {
}
