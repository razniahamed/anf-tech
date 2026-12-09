package com.anftech.bookstore.service;

import com.anftech.bookstore.dto.CartDtos.CartDto;
import com.anftech.bookstore.dto.CartDtos.CartItemDto;
import com.anftech.bookstore.dto.CartDtos.CartLine;
import com.anftech.bookstore.dto.CartDtos.CartWarning;
import com.anftech.bookstore.entity.Cart;
import com.anftech.bookstore.entity.CartItem;
import com.anftech.bookstore.entity.Product;
import com.anftech.bookstore.exception.ApiException;
import com.anftech.bookstore.mapper.DtoMapper;
import com.anftech.bookstore.repository.CartRepository;
import com.anftech.bookstore.repository.ProductRepository;
import com.anftech.bookstore.repository.UserRepository;
import com.anftech.bookstore.util.TextUtils;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.function.Function;
import java.util.stream.Collectors;

/**
 * Guest carts live in localStorage and are only validated here; registered customers get a server cart
 * (merged with the guest cart at login). Prices are always the current server prices.
 */
@Service
public class CartService {

    private final CartRepository carts;
    private final ProductRepository products;
    private final UserRepository users;

    public CartService(CartRepository carts, ProductRepository products, UserRepository users) {
        this.carts = carts;
        this.products = products;
        this.users = users;
    }

    /** Guest cart check: returns current prices, caps quantities to stock, drops unavailable items. */
    @Transactional(readOnly = true)
    public CartDto validate(List<CartLine> lines) {
        Map<Long, BigDecimal> previousPrices = new LinkedHashMap<>();
        if (lines != null) lines.stream().filter(l -> l.knownPrice() != null)
                .forEach(l -> previousPrices.put(l.productId(), l.knownPrice()));
        Map<Long, Integer> merged = mergeLines(lines);
        Map<Long, Product> found = products.findAllById(merged.keySet()).stream()
                .collect(Collectors.toMap(Product::getId, Function.identity()));
        List<CartItemDto> items = new ArrayList<>();
        List<CartWarning> warnings = new ArrayList<>();
        for (Map.Entry<Long, Integer> e : merged.entrySet()) {
            Product p = found.get(e.getKey());
            Integer qty = checkLine(p, e.getKey(), e.getValue(), warnings);
            if (qty == null) continue;
            BigDecimal prev = previousPrices.get(p.getId());
            if (prev != null && prev.compareTo(p.getPrice()) != 0) {
                warnings.add(new CartWarning(p.getId(), "PRICE_CHANGED",
                        "Price changed from " + TextUtils.lkr(prev) + " to " + TextUtils.lkr(p.getPrice())));
            }
            items.add(item(null, p, qty));
        }
        return dto(items, warnings);
    }

    @Transactional
    public CartDto get(Long userId) {
        Cart cart = cartFor(userId);
        List<CartWarning> warnings = new ArrayList<>();
        // drop lines whose product disappeared and cap quantities to current stock
        cart.getItems().removeIf(ci -> checkLine(ci.getProduct(), ci.getProduct().getId(), ci.getQuantity(), warnings) == null);
        for (CartItem ci : cart.getItems()) {
            int max = DtoMapper.maxQty(ci.getProduct());
            if (ci.getQuantity() > max) ci.setQuantity(max);
        }
        return dto(cart, warnings);
    }

    @Transactional
    public CartDto add(Long userId, Long productId, int quantity) {
        Product p = publicProduct(productId);
        Cart cart = cartFor(userId);
        Optional<CartItem> existing = cart.getItems().stream().filter(ci -> ci.getProduct().getId().equals(productId)).findFirst();
        int newQty = existing.map(CartItem::getQuantity).orElse(0) + quantity;
        ensureStock(p, newQty);
        if (existing.isPresent()) {
            existing.get().setQuantity(newQty);
        } else {
            CartItem ci = new CartItem();
            ci.setCart(cart);
            ci.setProduct(p);
            ci.setQuantity(newQty);
            cart.getItems().add(ci);
        }
        carts.saveAndFlush(cart);
        return dto(cart, List.of());
    }

    @Transactional
    public CartDto update(Long userId, Long itemId, int quantity) {
        Cart cart = cartFor(userId);
        CartItem ci = cart.getItems().stream().filter(i -> i.getId().equals(itemId)).findFirst()
                .orElseThrow(() -> ApiException.notFound("Cart item"));
        ensureStock(publicProduct(ci.getProduct().getId()), quantity);
        ci.setQuantity(quantity);
        return dto(cart, List.of());
    }

    @Transactional
    public CartDto remove(Long userId, Long itemId) {
        Cart cart = cartFor(userId);
        cart.getItems().removeIf(i -> i.getId().equals(itemId));
        return dto(cart, List.of());
    }

    @Transactional
    public void clear(Long userId) {
        carts.findByUser_Id(userId).ifPresent(c -> c.getItems().clear());
    }

    /** Guest cart → server cart at login: quantities summed, capped by stock and 99. */
    @Transactional
    public CartDto merge(Long userId, List<CartLine> lines) {
        Cart cart = cartFor(userId);
        List<CartWarning> warnings = new ArrayList<>();
        for (Map.Entry<Long, Integer> e : mergeLines(lines).entrySet()) {
            Product p = products.findById(e.getKey()).orElse(null);
            if (p == null || !p.isPublic() || p.getStockQuantity() <= 0) continue;
            Optional<CartItem> existing = cart.getItems().stream().filter(ci -> ci.getProduct().getId().equals(p.getId())).findFirst();
            int wanted = existing.map(CartItem::getQuantity).orElse(0) + e.getValue();
            int capped = Math.min(wanted, DtoMapper.maxQty(p));
            if (capped < wanted) {
                warnings.add(new CartWarning(p.getId(), "QUANTITY_REDUCED", "Only " + capped + " available – quantity set to " + capped));
            }
            if (existing.isPresent()) existing.get().setQuantity(capped);
            else {
                CartItem ci = new CartItem();
                ci.setCart(cart);
                ci.setProduct(p);
                ci.setQuantity(capped);
                cart.getItems().add(ci);
            }
        }
        carts.saveAndFlush(cart);
        return dto(cart, warnings);
    }

    // ------------------------------------------------------------------ helpers

    private Cart cartFor(Long userId) {
        return carts.findByUser_Id(userId).orElseGet(() -> {
            Cart c = new Cart();
            c.setUser(users.getReferenceById(userId));
            return carts.save(c);
        });
    }

    private Product publicProduct(Long id) {
        return products.findById(id).filter(Product::isPublic).orElseThrow(() -> ApiException.notFound("Product"));
    }

    private static void ensureStock(Product p, int qty) {
        if (qty > DtoMapper.MAX_ORDER_QTY) throw ApiException.businessRule("You can order at most 99 of one item.");
        if (qty > p.getStockQuantity()) {
            throw ApiException.insufficientStock(p.getStockQuantity() == 0 ? "This item is out of stock."
                    : "Only " + p.getStockQuantity() + " left in stock.", List.of(Map.of("productId", p.getId(), "available", p.getStockQuantity())));
        }
    }

    /** @return the allowed quantity, or null when the line must be removed */
    private static Integer checkLine(Product p, Long productId, int qty, List<CartWarning> warnings) {
        if (p == null || !p.isPublic()) {
            warnings.add(new CartWarning(productId, "UNAVAILABLE", "This item is no longer available and was removed"));
            return null;
        }
        if (p.getStockQuantity() <= 0) {
            warnings.add(new CartWarning(productId, "UNAVAILABLE", p.getName() + " is out of stock and was removed"));
            return null;
        }
        int max = DtoMapper.maxQty(p);
        if (qty > max) {
            warnings.add(new CartWarning(productId, "QUANTITY_REDUCED", "Only " + max + " left – quantity set to " + max));
            return max;
        }
        return qty;
    }

    private static Map<Long, Integer> mergeLines(List<CartLine> lines) {
        Map<Long, Integer> merged = new LinkedHashMap<>();
        if (lines != null) lines.forEach(l -> merged.merge(l.productId(), l.quantity(), Integer::sum));
        return merged;
    }

    private static CartItemDto item(Long itemId, Product p, int qty) {
        return new CartItemDto(itemId, p.getId(), p.getSlug(), p.getName(), DtoMapper.coverUrl(p), p.getPrice(), qty,
                p.getPrice().multiply(BigDecimal.valueOf(qty)), p.getStockStatus(), DtoMapper.maxQty(p));
    }

    private static CartDto dto(Cart cart, List<CartWarning> warnings) {
        return dto(cart.getItems().stream().map(ci -> item(ci.getId(), ci.getProduct(), ci.getQuantity())).toList(), warnings);
    }

    private static CartDto dto(List<CartItemDto> items, List<CartWarning> warnings) {
        int count = items.stream().mapToInt(CartItemDto::quantity).sum();
        BigDecimal total = items.stream().map(CartItemDto::lineTotal).reduce(BigDecimal.ZERO, BigDecimal::add);
        return new CartDto(items, count, total, warnings);
    }
}
