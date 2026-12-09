package com.anftech.bookstore.repository;

import com.anftech.bookstore.entity.InventoryTransaction;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

public interface InventoryTransactionRepository extends JpaRepository<InventoryTransaction, Long> {

    Page<InventoryTransaction> findByProduct_IdOrderByCreatedAtDescIdDesc(Long productId, Pageable pageable);
}