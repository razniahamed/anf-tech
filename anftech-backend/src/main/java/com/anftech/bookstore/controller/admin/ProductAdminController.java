package com.anftech.bookstore.controller.admin;

import com.anftech.bookstore.dto.AdminDtos.AltTextRequest;
import com.anftech.bookstore.dto.AdminDtos.CreatedRef;
import com.anftech.bookstore.dto.AdminDtos.FeaturedRequest;
import com.anftech.bookstore.dto.AdminDtos.ImageOrderItem;
import com.anftech.bookstore.dto.AdminDtos.InventoryItem;
import com.anftech.bookstore.dto.AdminDtos.InventoryTxDto;
import com.anftech.bookstore.dto.AdminDtos.ProductAdminDetail;
import com.anftech.bookstore.dto.AdminDtos.ProductListItem;
import com.anftech.bookstore.dto.AdminDtos.ProductRequest;
import com.anftech.bookstore.dto.AdminDtos.StatusRequest;
import com.anftech.bookstore.dto.AdminDtos.StockAdjustmentRequest;
import com.anftech.bookstore.dto.AdminDtos.StockDto;
import com.anftech.bookstore.dto.AdminDtos.ThresholdRequest;
import com.anftech.bookstore.dto.CatalogDtos.ImageDto;
import com.anftech.bookstore.dto.common.PageResponse;
import com.anftech.bookstore.service.InventoryService;
import com.anftech.bookstore.service.ProductAdminService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

/** Products, product images and inventory (06 §6.4–6.5). */
@RestController
@RequestMapping("/api/admin")
@PreAuthorize("hasAnyRole('STAFF','SUPER_ADMIN')")
public class ProductAdminController {

    private final ProductAdminService products;
    private final InventoryService inventory;

    public ProductAdminController(ProductAdminService products, InventoryService inventory) {
        this.products = products;
        this.inventory = inventory;
    }

    @GetMapping("/products")
    public PageResponse<ProductListItem> list(@RequestParam(required = false) String q,
                                              @RequestParam(required = false) Long languageId,
                                              @RequestParam(required = false) Long gradeId,
                                              @RequestParam(required = false) Long subjectId,
                                              @RequestParam(required = false) Long termId,
                                              @RequestParam(required = false) Long unitId,
                                              @RequestParam(required = false) Long typeId,
                                              @RequestParam(required = false) Boolean active,
                                              @RequestParam(required = false) Boolean featured,
                                              @RequestParam(required = false) String stockStatus,
                                              @RequestParam(defaultValue = "0") int page,
                                              @RequestParam(defaultValue = "20") int size,
                                              @RequestParam(required = false) String sort) {
        return products.list(q, languageId, gradeId, subjectId, termId, unitId, typeId, active, featured, stockStatus, page, size, sort);
    }

    @GetMapping("/products/{id}")
    public ProductAdminDetail get(@PathVariable Long id) { return products.get(id); }

    @PostMapping("/products")
    @ResponseStatus(HttpStatus.CREATED)
    public CreatedRef create(@Valid @RequestBody ProductRequest r) { return products.create(r); }

    @PutMapping("/products/{id}")
    public ProductAdminDetail update(@PathVariable Long id, @Valid @RequestBody ProductRequest r) { return products.update(id, r); }

    @PatchMapping("/products/{id}/status")
    public ProductAdminDetail status(@PathVariable Long id, @Valid @RequestBody StatusRequest r) { return products.setActive(id, r.active()); }

    @PatchMapping("/products/{id}/featured")
    public ProductAdminDetail featured(@PathVariable Long id, @Valid @RequestBody FeaturedRequest r) { return products.setFeatured(id, r.featured()); }

    @DeleteMapping("/products/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        products.delete(id);
        return ResponseEntity.noContent().build();
    }

    // ---------------------------------------------------------------- images
    @PostMapping(value = "/products/{id}/images", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public List<ImageDto> addImages(@PathVariable Long id, @RequestPart("files") List<MultipartFile> files) {
        return products.addImages(id, files);
    }

    @PutMapping("/products/{id}/images/{imageId}/cover")
    public List<ImageDto> cover(@PathVariable Long id, @PathVariable Long imageId) { return products.setCover(id, imageId); }

    @PutMapping("/products/{id}/images/order")
    public List<ImageDto> order(@PathVariable Long id, @Valid @RequestBody List<ImageOrderItem> order) { return products.reorderImages(id, order); }

    @PatchMapping("/products/{id}/images/{imageId}")
    public List<ImageDto> alt(@PathVariable Long id, @PathVariable Long imageId, @Valid @RequestBody AltTextRequest r) {
        return products.altText(id, imageId, r.altText());
    }

    @DeleteMapping("/products/{id}/images/{imageId}")
    public List<ImageDto> deleteImage(@PathVariable Long id, @PathVariable Long imageId) { return products.deleteImage(id, imageId); }

    // ---------------------------------------------------------------- inventory
    @GetMapping("/inventory")
    public PageResponse<InventoryItem> inventory(@RequestParam(required = false) String q,
                                                 @RequestParam(required = false) String stockStatus,
                                                 @RequestParam(required = false) Long languageId,
                                                 @RequestParam(required = false) Long gradeId,
                                                 @RequestParam(required = false) Long subjectId,
                                                 @RequestParam(required = false) Long typeId,
                                                 @RequestParam(defaultValue = "0") int page,
                                                 @RequestParam(defaultValue = "20") int size) {
        return inventory.list(q, stockStatus, languageId, gradeId, subjectId, typeId, page, size);
    }

    @PostMapping("/inventory/{productId}/adjustments")
    public StockDto adjust(@PathVariable Long productId, @Valid @RequestBody StockAdjustmentRequest r) { return inventory.adjust(productId, r); }

    @PatchMapping("/inventory/{productId}/threshold")
    public StockDto threshold(@PathVariable Long productId, @Valid @RequestBody ThresholdRequest r) {
        return inventory.threshold(productId, r.lowStockThreshold());
    }

    @GetMapping("/inventory/{productId}/transactions")
    public PageResponse<InventoryTxDto> history(@PathVariable Long productId, @RequestParam(defaultValue = "0") int page,
                                                @RequestParam(defaultValue = "20") int size) {
        return inventory.history(productId, page, size);
    }
}
