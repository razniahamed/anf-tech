package com.anftech.bookstore.entity.enums;

public enum RoleCode {
    CUSTOMER, STAFF, SUPER_ADMIN;
    public boolean isAdmin() { return this != CUSTOMER; }
}
