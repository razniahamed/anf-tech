package com.anftech.bookstore.repository;

import com.anftech.bookstore.entity.Product;
import com.anftech.bookstore.entity.enums.ProductCategory;
import jakarta.persistence.LockModeType;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;

import java.time.Instant;
import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface ProductRepository extends JpaRepository<Product, Long>, JpaSpecificationExecutor<Product> {

    Optional<Product> findBySlugAndDeletedAtIsNull(String slug);

    Optional<Product> findByIdAndDeletedAtIsNull(Long id);

    boolean existsBySlug(String slug);

    /** Row locks for stock deduction, always taken in id order to avoid deadlocks. */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select p from Product p where p.id in :ids order by p.id")
    List<Product> lockAllByIdIn(Collection<Long> ids);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select p from Product p where p.id = :id and p.deletedAt is null")
    Optional<Product> lockById(Long id);

    long countByDeletedAtIsNull();

    long countByDeletedAtIsNullAndProductType_Category(ProductCategory category);

    @Query("select count(p) from Product p where p.deletedAt is null and p.stockQuantity > 0 and p.stockQuantity <= p.lowStockThreshold")
    long countLowStock();

    @Query("select count(p) from Product p where p.deletedAt is null and p.stockQuantity = 0")
    long countOutOfStock();

    @Query("""
            select p from Product p where p.deletedAt is null and p.stockQuantity <= p.lowStockThreshold
            order by p.stockQuantity asc, p.name asc""")
    List<Product> findLowOrOutOfStock(Pageable pageable);

    long countByOffering_Id(Long offeringId);

    long countByTerm_Id(Long termId);

    long countByUnit_Id(Long unitId);

    long countByProductType_Id(Long typeId);

    long countByOffering_Language_Id(Long languageId);

    long countByOffering_Grade_Id(Long gradeId);

    long countByOffering_Subject_Id(Long subjectId);

    /** Best sellers: quantities in CONFIRMED…DELIVERED orders since a date. */
    @Query("""
            select oi.product.id from OrderItem oi join oi.order o
            where o.status in (com.anftech.bookstore.entity.enums.OrderStatus.CONFIRMED,
                               com.anftech.bookstore.entity.enums.OrderStatus.PROCESSING,
                               com.anftech.bookstore.entity.enums.OrderStatus.READY_FOR_DELIVERY,
                               com.anftech.bookstore.entity.enums.OrderStatus.DELIVERED)
              and o.createdAt >= :since
            group by oi.product.id order by sum(oi.quantity) desc""")
    List<Long> bestSellerIds(Instant since, Pageable pageable);
}
