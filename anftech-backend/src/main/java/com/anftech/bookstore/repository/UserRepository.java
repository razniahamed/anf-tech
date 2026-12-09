package com.anftech.bookstore.repository;

import com.anftech.bookstore.entity.User;
import com.anftech.bookstore.entity.enums.RoleCode;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface UserRepository extends JpaRepository<User, Long> {

    Optional<User> findByEmail(String email);

    boolean existsByEmail(String email);

    long countByRole_Code(RoleCode code);

    long countByRole_CodeAndActiveTrue(RoleCode code);

    List<User> findByRole_CodeInOrderByFullNameAsc(Collection<RoleCode> codes);

    @Query("""
            select u from User u where u.role.code = com.anftech.bookstore.entity.enums.RoleCode.CUSTOMER
            and (:q is null or lower(u.fullName) like lower(concat('%', :q, '%'))
                 or lower(u.email) like lower(concat('%', :q, '%')) or u.phone like concat('%', :q, '%'))
            and (:active is null or u.active = :active)""")
    Page<User> searchCustomers(String q, Boolean active, Pageable pageable);
}