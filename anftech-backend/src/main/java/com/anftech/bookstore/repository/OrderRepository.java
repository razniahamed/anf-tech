package com.anftech.bookstore.repository;

import com.anftech.bookstore.entity.CustomerOrder;
import com.anftech.bookstore.entity.enums.OrderStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.Optional;

public interface OrderRepository extends JpaRepository<CustomerOrder, Long>, JpaSpecificationExecutor<CustomerOrder> {

    Optional<CustomerOrder> findByOrderNumberAndUser_Id(String orderNumber, Long userId);

    Page<CustomerOrder> findByUser_IdOrderByCreatedAtDesc(Long userId, Pageable pageable);

    long countByStatus(OrderStatus status);

    long countByUser_Id(Long userId);

    @Query("select coalesce(sum(o.totalAmount), 0) from CustomerOrder o where o.user.id = :userId and o.status <> com.anftech.bookstore.entity.enums.OrderStatus.CANCELLED")
    BigDecimal totalSpentByUser(Long userId);

    List<CustomerOrder> findTop10ByOrderByCreatedAtDesc();

    List<CustomerOrder> findByStatusAndCreatedAtBeforeOrderByCreatedAtAsc(OrderStatus status, Instant before);

    List<CustomerOrder> findByCreatedAtGreaterThanEqual(Instant since);

    @Query("select o.status, count(o) from CustomerOrder o group by o.status")
    List<Object[]> countGroupedByStatus();

    @Query("""
            select oi.product.id, oi.productName, sum(oi.quantity) from OrderItem oi join oi.order o
            where o.status <> com.anftech.bookstore.entity.enums.OrderStatus.CANCELLED
              and o.status <> com.anftech.bookstore.entity.enums.OrderStatus.PENDING
              and o.status <> com.anftech.bookstore.entity.enums.OrderStatus.CONTACTED
            group by oi.product.id, oi.productName order by sum(oi.quantity) desc""")
    List<Object[]> topProducts(Pageable pageable);
}
