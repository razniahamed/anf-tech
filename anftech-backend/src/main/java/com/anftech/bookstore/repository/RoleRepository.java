package com.anftech.bookstore.repository;

import com.anftech.bookstore.entity.Role;
import com.anftech.bookstore.entity.enums.RoleCode;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface RoleRepository extends JpaRepository<Role, Long> {

    Optional<Role> findByCode(RoleCode code);
}