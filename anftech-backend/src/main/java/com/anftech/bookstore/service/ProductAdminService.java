package com.anftech.bookstore.service;

import com.anftech.bookstore.dto.AdminDtos.CreatedRef;
import com.anftech.bookstore.dto.AdminDtos.ImageOrderItem;
import com.anftech.bookstore.dto.AdminDtos.ProductAdminDetail;
import com.anftech.bookstore.dto.AdminDtos.ProductListItem;
import com.anftech.bookstore.dto.AdminDtos.ProductRequest;
import com.anftech.bookstore.dto.CatalogDtos.ImageDto;
import com.anftech.bookstore.dto.common.PageResponse;
import com.anftech.bookstore.entity.InventoryTransaction;
import com.anftech.bookstore.entity.Product;
import com.anftech.bookstore.entity.ProductImage;
import com.anftech.bookstore.entity.ProductType;
import com.anftech.bookstore.entity.SubjectOffering;
import com.anftech.bookstore.entity.Term;
import com.anftech.bookstore.entity.Unit;
import com.anftech.bookstore.entity.enums.InventoryTransactionType;
import com.anftech.bookstore.exception.ApiException;
import com.anftech.bookstore.mapper.DtoMapper;
import com.anftech.bookstore.repository.CartItemRepository;
import com.anftech.bookstore.repository.InventoryTransactionRepository;
import com.anftech.bookstore.repository.ProductRepository;
import com.anftech.bookstore.repository.ProductSpecifications;
import com.anftech.bookstore.repository.ProductSpecifications.Filter;
import com.anftech.bookstore.repository.ProductTypeRepository;
import com.anftech.bookstore.repository.TermRepository;
import com.anftech.bookstore.repository.UnitRepository;
import com.anftech.bookstore.security.CurrentUser;
import com.anftech.bookstore.service.storage.FileStorageService;
import com.anftech.bookstore.util.TextUtils;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

/** Admin product management and product images (06 §6.4). */
@Service
@PreAuthorize("hasAnyRole('STAFF','SUPER_ADMIN')")
public class ProductAdminService {

    private static final int MAX_IMAGES = 8;

    private final ProductRepository products;
    private final ProductTypeRepository types;
    private final TermRepository terms;
    private final UnitRepository units;
    private final OfferingAdminService offeringService;
    private final InventoryTransactionRepository txs;
    private final CartItemRepository cartItems;
    private final FileStorageService storage;
    private final SettingsService settings;
    private final CurrentUser currentUser;

    public ProductAdminService(ProductRepository products, ProductTypeRepository types, TermRepository terms,
                               UnitRepository units, OfferingAdminService offeringService,
                               InventoryTransactionRepository txs, CartItemRepository cartItems,
                               FileStorageService storage, SettingsService settings, CurrentUser currentUser) {
        this.products = products;
        this.types = types;
        this.terms = terms;
        this.units = units;
        this.offeringService = offeringService;
        this.txs = txs;
        this.cartItems = cartItems;
        this.storage = storage;
        this.settings = settings;
        this.currentUser = currentUser;
    }

    @Transactional(readOnly = true)
    public PageResponse<ProductListItem> list(String q, Long languageId, Long gradeId, Long subjectId, Long termId,
                                              Long unitId, Long typeId, Boolean active, Boolean featured,
                                              String stockStatus, int page, int size, String sort) {
        Filter f = new Filter(false, ProductSpecifications.words(q), null, null, null, null, unitId, null, null,
                languageId, gradeId, subjectId, termId, typeId, null, null, null, null, featured, active, stockStatus);
        Sort s = switch (sort == null ? "" : sort) {
            case "name" -> Sort.by("name");
            case "price_asc" -> Sort.by(Sort.Order.asc("price"));
            case "price_desc" -> Sort.by(Sort.Order.desc("price"));
            case "stock" -> Sort.by(Sort.Order.asc("stockQuantity"));
            default -> Sort.by(Sort.Order.desc("updatedAt"), Sort.Order.desc("id"));
        };
        return PageResponse.of(products.findAll(ProductSpecifications.of(f),
                PageRequest.of(Math.max(page, 0), Math.min(Math.max(size, 1), 100), s)), ProductAdminService::listItem);
    }

    @Transactional(readOnly = true)
    public ProductAdminDetail get(Long id) {
        return detail(load(id));
    }

    @Transactional
    public CreatedRef create(ProductRequest req) {
        Product p = new Product();
        apply(p, req, null);
        int stock = req.initialStock() == null ? 0 : req.initialStock();
        p.setStockQuantity(stock);
        p.setLowStockThreshold(req.lowStockThreshold() == null ? settings.defaultLowStockThreshold() : req.lowStockThreshold());
        p.setCreatedBy(currentUser.referenceOrNull());
        products.save(p);
        if (stock > 0) {
            txs.save(InventoryTransaction.of(p, InventoryTransactionType.INITIAL_STOCK, stock, null, "Initial stock",
                    currentUser.referenceOrNull()));
        }
        return new CreatedRef(p.getId(), p.getSlug());
    }

    @Transactional
    public ProductAdminDetail update(Long id, ProductRequest req) {
        Product p = load(id);
        if (req.version() == null) throw ApiException.badRequest("version is required.");
        if (req.version() != p.getVersion()) throw ApiException.stale();
        apply(p, req, id);
        if (req.lowStockThreshold() != null) p.setLowStockThreshold(req.lowStockThreshold());
        products.saveAndFlush(p);
        return detail(p);
    }

    @Transactional
    public ProductAdminDetail setActive(Long id, boolean active) {
        Product p = load(id);
        p.setActive(active);
        products.saveAndFlush(p);
        return detail(p);
    }

    @Transactional
    public ProductAdminDetail setFeatured(Long id, boolean featured) {
        Product p = load(id);
        p.setFeatured(featured);
        products.saveAndFlush(p);
        return detail(p);
    }

    /** Soft delete (orders keep their history) and remove the product from every cart. */
    @Transactional
    public void delete(Long id) {
        Product p = load(id);
        p.setDeletedAt(Instant.now());
        p.setActive(false);
        p.setFeatured(false);
        // free the slug so a new product can reuse it later
        String freed = p.getSlug() + "-deleted-" + p.getId();
        p.setSlug(freed.length() > 220 ? freed.substring(freed.length() - 220) : freed);
        cartItems.deleteByProductId(id);
    }

    // ================================================================== images

    @Transactional
    public List<ImageDto> addImages(Long id, List<MultipartFile> files) {
        Product p = load(id);
        if (files == null || files.isEmpty()) throw ApiException.badRequest("Choose at least one image.");
        if (p.getImages().size() + files.size() > MAX_IMAGES) {
            throw ApiException.businessRule("A product can have at most " + MAX_IMAGES + " images.");
        }
        int order = p.getImages().stream().mapToInt(ProductImage::getDisplayOrder).max().orElse(-1) + 1;
        boolean hasCover = p.getImages().stream().anyMatch(ProductImage::isCover);
        List<String> stored = new ArrayList<>();
        try {
            for (MultipartFile f : files) {
                String path = storage.storeImage(f, "products/" + id);
                stored.add(path);
                ProductImage img = new ProductImage();
                img.setProduct(p);
                img.setFilePath(path);
                img.setAltText(p.getName().length() > 200 ? p.getName().substring(0, 200) : p.getName());
                img.setDisplayOrder(order++);
                if (!hasCover) {
                    img.setCover(true);
                    hasCover = true;
                }
                p.getImages().add(img);
            }
            products.saveAndFlush(p);
        } catch (RuntimeException e) {
            stored.forEach(storage::delete); // don't leave orphan files behind
            throw e;
        }
        return images(p);
    }

    @Transactional
    public List<ImageDto> setCover(Long id, Long imageId) {
        Product p = load(id);
        image(p, imageId);
        p.getImages().forEach(i -> i.setCover(i.getId().equals(imageId)));
        return images(p);
    }

    @Transactional
    public List<ImageDto> reorderImages(Long id, List<ImageOrderItem> order) {
        Product p = load(id);
        Map<Long, Integer> m = order.stream().collect(Collectors.toMap(ImageOrderItem::imageId, ImageOrderItem::displayOrder, (a, b) -> b));
        p.getImages().forEach(i -> { if (m.containsKey(i.getId())) i.setDisplayOrder(m.get(i.getId())); });
        products.saveAndFlush(p);
        return images(p);
    }

    @Transactional
    public List<ImageDto> altText(Long id, Long imageId, String alt) {
        Product p = load(id);
        image(p, imageId).setAltText(TextUtils.trimToNull(alt));
        return images(p);
    }

    @Transactional
    public List<ImageDto> deleteImage(Long id, Long imageId) {
        Product p = load(id);
        ProductImage img = image(p, imageId);
        boolean wasCover = img.isCover();
        String path = img.getFilePath();
        p.getImages().remove(img);
        if (wasCover && !p.getImages().isEmpty()) p.getImages().getFirst().setCover(true);
        products.saveAndFlush(p);
        storage.delete(path);
        return images(p);
    }

    // ================================================================== helpers

    private void apply(Product p, ProductRequest req, Long id) {
        ProductType type = types.findById(req.productTypeId()).orElseThrow(() -> ApiException.notFound("Product type"));
        SubjectOffering o = offeringService.offeringFor(req.languageId(), req.gradeId(), req.subjectId());
        Term term = null;
        Unit unit = null;
        if (req.termId() != null) term = terms.findById(req.termId()).orElseThrow(() -> ApiException.notFound("Term"));
        if (req.unitId() != null) {
            if (term == null) throw ApiException.businessRule("Choose a term before choosing a unit.");
            unit = units.findById(req.unitId()).orElseThrow(() -> ApiException.notFound("Unit"));
            if (!unit.getOffering().getId().equals(o.getId()) || !unit.getTerm().getId().equals(term.getId())) {
                throw ApiException.businessRule("The chosen unit doesn't belong to this subject and term.");
            }
        }
        String name = TextUtils.plain(req.name());
        if (name == null || name.length() < 3) throw ApiException.badRequest("Enter a product name (at least 3 characters).");
        String slug = TextUtils.trimToNull(req.slug());
        if (slug == null) {
            slug = id != null && name.equals(p.getName()) ? p.getSlug() : uniqueSlug(TextUtils.slugify(name), id == null ? null : p);
        } else if (products.existsBySlug(slug) && (id == null || !slug.equals(p.getSlug()))) {
            throw ApiException.duplicate("The URL name \"" + slug + "\" is already used by another product.");
        }
        p.setProductType(type);
        p.setOffering(o);
        p.setTerm(term);
        p.setUnit(unit);
        p.setName(name);
        p.setSlug(slug);
        p.setAuthor(TextUtils.trimToNull(req.author()));
        p.setPublisher(TextUtils.trimToNull(req.publisher()));
        p.setShortDescription(TextUtils.plain(req.shortDescription()));
        p.setDescription(TextUtils.plain(req.description()));
        p.setPrice(req.price());
        if (req.active() != null) p.setActive(req.active());
        if (req.featured() != null) p.setFeatured(req.featured());
    }

    /** Adds -2, -3 … until the slug is free (the product's own current slug counts as free). */
    private String uniqueSlug(String base, Product current) {
        if (base.length() > 200) base = base.substring(0, 200);
        String slug = base;
        for (int i = 2; products.existsBySlug(slug) && (current == null || !slug.equals(current.getSlug())); i++) {
            slug = base + "-" + i;
        }
        return slug;
    }

    private Product load(Long id) {
        return products.findByIdAndDeletedAtIsNull(id).orElseThrow(() -> ApiException.notFound("Product"));
    }

    private static ProductImage image(Product p, Long imageId) {
        return p.getImages().stream().filter(i -> i.getId().equals(imageId)).findFirst()
                .orElseThrow(() -> ApiException.notFound("Image"));
    }

    private static List<ImageDto> images(Product p) {
        return p.getImages().stream().map(DtoMapper::image).toList();
    }

    static ProductListItem listItem(Product p) {
        SubjectOffering o = p.getOffering();
        return new ProductListItem(p.getId(), p.getSlug(), p.getName(), p.getProductType().getName(),
                o.getLanguage().getName(), o.getGrade().getName(), o.getSubject().getName(),
                p.getTerm() == null ? null : p.getTerm().getName(), p.getUnit() == null ? null : p.getUnit().getTitle(),
                p.getPrice(), p.getStockQuantity(), p.getLowStockThreshold(), p.getStockStatus(), p.isActive(),
                p.isFeatured(), DtoMapper.coverUrl(p), p.getUpdatedAt());
    }

    private static ProductAdminDetail detail(Product p) {
        SubjectOffering o = p.getOffering();
        return new ProductAdminDetail(p.getId(), p.getSlug(), p.getName(), p.getProductType().getId(),
                o.getLanguage().getId(), o.getGrade().getId(), o.getSubject().getId(),
                p.getTerm() == null ? null : p.getTerm().getId(), p.getUnit() == null ? null : p.getUnit().getId(),
                p.getAuthor(), p.getPublisher(), p.getShortDescription(), p.getDescription(), p.getPrice(),
                p.getStockQuantity(), p.getLowStockThreshold(), p.isActive(), p.isFeatured(), p.getVersion(),
                images(p));
    }
}
