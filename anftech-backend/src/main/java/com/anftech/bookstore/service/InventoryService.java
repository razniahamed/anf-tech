package com.anftech.bookstore.service;

import com.anftech.bookstore.dto.AdminDtos.InventoryItem;
import com.anftech.bookstore.dto.AdminDtos.InventoryTxDto;
import com.anftech.bookstore.dto.AdminDtos.StockAdjustmentRequest;
import com.anftech.bookstore.dto.AdminDtos.StockDto;
import com.anftech.bookstore.dto.common.PageResponse;
import com.anftech.bookstore.entity.InventoryTransaction;
import com.anftech.bookstore.entity.Product;
import com.anftech.bookstore.entity.enums.InventoryTransactionType;
import com.anftech.bookstore.exception.ApiException;
import com.anftech.bookstore.repository.InventoryTransactionRepository;
import com.anftech.bookstore.repository.ProductRepository;
import com.anftech.bookstore.repository.ProductSpecifications;
import com.anftech.bookstore.repository.ProductSpecifications.Filter;
import com.anftech.bookstore.security.CurrentUser;
import com.anftech.bookstore.util.TextUtils;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Stock levels, adjustments and history. Stock only ever changes through an inventory transaction (BR-04). */
@Service
public class InventoryService {

    private final ProductRepository products;
    private final InventoryTransactionRepository txs;
    private final CurrentUser currentUser;

    public InventoryService(ProductRepository products, InventoryTransactionRepository txs, CurrentUser currentUser) {
        this.products = products;
        this.txs = txs;
        this.currentUser = currentUser;
    }

    @Transactional(readOnly = true)
    public PageResponse<InventoryItem> list(String q, String stockStatus, Long languageId, Long gradeId, Long subjectId,
                                            Long typeId, int page, int size) {
        Filter f = new Filter(false, ProductSpecifications.words(q), null, null, null, null, null, null, null,
                languageId, gradeId, subjectId, null, typeId, null, null, null, null, null, null, stockStatus);
        Sort sort = Sort.by(Sort.Order.asc("stockQuantity"), Sort.Order.asc("name"));
        return PageResponse.of(products.findAll(ProductSpecifications.of(f), PageRequest.of(page, Math.min(size, 100), sort)),
                InventoryService::item);
    }

    @Transactional
    public StockDto adjust(Long productId, StockAdjustmentRequest req) {
        if (req.type() != InventoryTransactionType.RESTOCK && req.type() != InventoryTransactionType.ADJUSTMENT) {
            throw ApiException.badRequest("Use RESTOCK or ADJUSTMENT.");
        }
        int change = req.quantityChange();
        if (change == 0) throw ApiException.badRequest("Enter a quantity other than 0.");
        if (req.type() == InventoryTransactionType.RESTOCK && change < 0) {
            throw ApiException.badRequest("A restock must add stock. Use an adjustment to remove stock.");
        }
        String note = TextUtils.plain(req.note());
        if (req.type() == InventoryTransactionType.ADJUSTMENT && note == null) {
            throw ApiException.badRequest("Please give a reason for this adjustment.");
        }
        Product p = products.lockById(productId).orElseThrow(() -> ApiException.notFound("Product"));
        int after = p.getStockQuantity() + change;
        if (after < 0) throw ApiException.businessRule("Stock can't go below 0 (current stock is " + p.getStockQuantity() + ").");
        if (after > 100_000) throw ApiException.businessRule("Stock can't exceed 100,000.");
        p.setStockQuantity(after);
        txs.save(InventoryTransaction.of(p, req.type(), change, null, note, currentUser.referenceOrNull()));
        return new StockDto(p.getStockQuantity(), p.getStockStatus());
    }

    @Transactional
    public StockDto threshold(Long productId, int threshold) {
        Product p = products.findByIdAndDeletedAtIsNull(productId).orElseThrow(() -> ApiException.notFound("Product"));
        p.setLowStockThreshold(threshold);
        return new StockDto(p.getStockQuantity(), p.getStockStatus());
    }

    @Transactional(readOnly = true)
    public PageResponse<InventoryTxDto> history(Long productId, int page, int size) {
        return PageResponse.of(txs.findByProduct_IdOrderByCreatedAtDescIdDesc(productId, PageRequest.of(page, Math.min(size, 100))),
                t -> new InventoryTxDto(t.getId(), t.getType(), t.getQuantityChange(), t.getQuantityAfter(),
                        t.getOrder() == null ? null : t.getOrder().getOrderNumber(),
                        t.getOrder() == null ? null : t.getOrder().getId(), t.getNote(),
                        t.getCreatedBy() == null ? "System" : t.getCreatedBy().getFullName(), t.getCreatedAt()));
    }

    static InventoryItem item(Product p) {
        var o = p.getOffering();
        return new InventoryItem(p.getId(), p.getName(), o.getLanguage().getName(), o.getGrade().getName(),
                o.getSubject().getName(), p.getProductType().getName(), p.getStockQuantity(), p.getLowStockThreshold(),
                p.getStockStatus(), p.getUpdatedAt());
    }
}
