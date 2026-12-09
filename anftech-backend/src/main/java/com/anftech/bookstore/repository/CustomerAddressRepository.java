package com.anftech.bookstore.repository;

import com.anftech.bookstore.entity.CustomerAddress;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface CustomerAddressRepository extends JpaRepository<CustomerAddress, Long> {

    Optional<CustomerAddress> findFirstByUser_IdAndDefaultAddressTrue(Long userId);

    Optional<CustomerAddress> findFirstByUser_IdOrderByIdDesc(Long userId);
}