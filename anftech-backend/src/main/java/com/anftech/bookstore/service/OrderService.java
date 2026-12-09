package com.anftech.bookstore.service;

import com.anftech.bookstore.dto.CartDtos.CartLine;
import com.anftech.bookstore.dto.OrderDtos.AdminOrderDetailDto;
import com.anftech.bookstore.dto.OrderDtos.CustomerInfo;
import com.anftech.bookstore.dto.OrderDtos.MyOrderDetailDto;
import com.anftech.bookstore.dto.OrderDtos.OrderSummaryDto;
import com.anftech.bookstore.dto.OrderDtos.PlaceOrderRequest;
import com.anftech.bookstore.dto.OrderDtos.PlacedOrderDto;
import com.anftech.bookstore.dto.OrderDtos.StatusChangeRequest;
import com.anftech.bookstore.dto.OrderDtos.WhatsAppLink;
import com.anftech.bookstore.dto.common.PageResponse;
import com.anftech.bookstore.entity.CustomerAddress;
import com.anftech.bookstore.entity.CustomerOrder;
import com.anftech.bookstore.entity.InventoryTransaction;
import com.anftech.bookstore.entity.OrderItem;
import com.anftech.bookstore.entity.OrderStatusHistory;
import com.anftech.bookstore.entity.Product;
import com.anftech.bookstore.entity.User;
import com.anftech.bookstore.entity.enums.InventoryTransactionType;
import com.anftech.bookstore.entity.enums.OrderStatus;
import com.anftech.bookstore.exception.ApiException;
import com.anftech.bookstore.mapper.DtoMapper;
import com.anftech.bookstore.repository.CustomerAddressRepository;
import com.anftech.bookstore.repository.InventoryTransactionRepository;
import com.anftech.bookstore.repository.OrderRepository;
import com.anftech.bookstore.repository.OrderSpecifications;
import com.anftech.bookstore.repository.ProductRepository;
import com.anftech.bookstore.repository.UserRepository;
import com.anftech.bookstore.security.CurrentUser;
import com.anftech.bookstore.util.PhoneUtils;
import com.anftech.bookstore.util.TextUtils;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.Collection;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.function.Function;
import java.util.stream.Collectors;

/**
 * Order placement (server-side prices & stock), the admin status workflow and the stock rules:
 * stock is checked when an order is placed, deducted on CONFIRMED, restored on CANCELLED (BR-07).
 */
@Service
public class OrderService {

    private static final ZoneId COLOMBO = ZoneId.of("Asia/Colombo");

    private final OrderRepository orders;
    private final ProductRepository products;
    private final InventoryTransactionRepository inventoryTx;
    private final CustomerAddressRepository addresses;
    private final UserRepository users;
    private final OrderNumberGenerator numbers;
    private final SettingsService settings;
    private final CartService cartService;
    private final CurrentUser currentUser;

    public OrderService(OrderRepository orders, ProductRepository products, InventoryTransactionRepository inventoryTx,
                        CustomerAddressRepository addresses, UserRepository users, OrderNumberGenerator numbers,
                        SettingsService settings, CartService cartService, CurrentUser currentUser) {
        this.orders = orders;
        this.products = products;
        this.inventoryTx = inventoryTx;
        this.addresses = addresses;
        this.users = users;
        this.numbers = numbers;
        this.settings = settings;
        this.cartService = cartService;
        this.currentUser = currentUser;
    }

    // ================================================================== customer side

    @Transactional
    public PlacedOrderDto place(PlaceOrderRequest req, Long userId) {
        Set<Long> seen = new HashSet<>();
        for (CartLine l : req.items()) {
            if (!seen.add(l.productId())) throw ApiException.badRequest("Each product can appear only once in an order.");
        }
        Map<Long, Product> found = products.findAllById(seen).stream()
                .collect(Collectors.toMap(Product::getId, Function.identity()));

        List<Map<String, Object>> shortages = new ArrayList<>();
        for (CartLine l : req.items()) {
            Product p = found.get(l.productId());
            if (p == null || !p.isPublic()) {
                throw new ApiException(HttpStatus.NOT_FOUND, "NOT_FOUND",
                        "An item in your cart is no longer available. Please review your cart.", Map.of("productId", l.productId()));
            }
            if (l.quantity() > p.getStockQuantity()) {
                shortages.add(Map.of("productId", p.getId(), "name", p.getName(), "available", p.getStockQuantity()));
            }
        }
        if (!shortages.isEmpty()) {
            throw ApiException.insufficientStock("Some items don't have enough stock. Please update your cart.", shortages);
        }

        CustomerInfo c = req.customer();
        CustomerOrder o = new CustomerOrder();
        o.setOrderNumber(numbers.next());
        if (userId != null) o.setUser(users.getReferenceById(userId));
        o.setCustomerName(c.fullName().trim());
        o.setCustomerPhone(PhoneUtils.normalize(c.phone()));
        String wa = PhoneUtils.normalize(c.whatsappNumber());
        o.setCustomerWhatsapp(wa != null ? wa : o.getCustomerPhone());
        o.setCustomerEmail(TextUtils.trimToNull(c.email()));
        o.setAddressLine1(c.addressLine1().trim());
        o.setAddressLine2(TextUtils.trimToNull(c.addressLine2()));
        o.setCity(c.city().trim());
        o.setDistrict(c.district());
        o.setCustomerNote(TextUtils.plain(req.note()));

        BigDecimal total = BigDecimal.ZERO;
        for (CartLine l : req.items()) {
            Product p = found.get(l.productId());
            OrderItem item = new OrderItem();
            item.setOrder(o);
            item.setProduct(p);
            item.setProductName(p.getName());
            item.setUnitPrice(p.getPrice()); // prices come from the database, never from the client
            item.setQuantity(l.quantity());
            o.getItems().add(item);
            total = total.add(item.computeLineTotal());
        }
        o.setTotalAmount(total);
        o.getHistory().add(OrderStatusHistory.of(o, null, OrderStatus.PENDING, "Order placed on website", null));
        orders.save(o);

        if (userId != null) {
            if (Boolean.TRUE.equals(req.saveAsDefaultAddress())) saveDefaultAddress(userId, o);
            cartService.clear(userId);
        }

        String message = WhatsAppMessageBuilder.message(o, settings.get(SettingsService.BUSINESS_NAME), settings.get(SettingsService.FOOTER_NOTE));
        String shopNumber = settings.get(SettingsService.WHATSAPP);
        WhatsAppLink link = shopNumber == null ? null : new WhatsAppLink(WhatsAppMessageBuilder.url(shopNumber, message), message);
        return new PlacedOrderDto(o.getOrderNumber(), o.getStatus(), o.getCreatedAt(), DtoMapper.customer(o), DtoMapper.lines(o),
                o.getTotalAmount(), deliveryNote(), link, settings.get(SettingsService.PHONE));
    }

    @Transactional(readOnly = true)
    public PageResponse<OrderSummaryDto> myOrders(Long userId, int page, int size) {
        return PageResponse.of(orders.findByUser_IdOrderByCreatedAtDesc(userId, PageRequest.of(page, Math.min(size, 50))), DtoMapper::summary);
    }

    @Transactional(readOnly = true)
    public MyOrderDetailDto myOrder(Long userId, String orderNumber) {
        CustomerOrder o = orders.findByOrderNumberAndUser_Id(orderNumber, userId).orElseThrow(() -> ApiException.notFound("Order"));
        // customers see the timeline but never admin notes
        return new MyOrderDetailDto(o.getOrderNumber(), o.getCreatedAt(), o.getStatus(), DtoMapper.customer(o), o.getCustomerNote(),
                DtoMapper.lines(o), o.getTotalAmount(), o.getHistory().stream().map(h -> DtoMapper.history(h, false)).toList());
    }

    // ================================================================== admin side

    @Transactional(readOnly = true)
    public PageResponse<OrderSummaryDto> search(String q, Collection<OrderStatus> statuses, LocalDate from, LocalDate to,
                                                int page, int size, String sort) {
        Instant fromI = from == null ? null : from.atStartOfDay(COLOMBO).toInstant();
        Instant toI = to == null ? null : to.plusDays(1).atStartOfDay(COLOMBO).toInstant();
        Sort s = switch (sort == null ? "" : sort) {
            case "createdAt,asc" -> Sort.by(Sort.Order.asc("createdAt"));
            case "totalAmount,desc" -> Sort.by(Sort.Order.desc("totalAmount"));
            case "totalAmount,asc" -> Sort.by(Sort.Order.asc("totalAmount"));
            default -> Sort.by(Sort.Order.desc("createdAt"));
        };
        return PageResponse.of(orders.findAll(OrderSpecifications.of(q, statuses, fromI, toI),
                PageRequest.of(Math.max(page, 0), Math.min(Math.max(size, 1), 100), s)), DtoMapper::summary);
    }

    @Transactional(readOnly = true)
    public AdminOrderDetailDto adminDetail(Long id) {
        return adminDto(load(id));
    }

    @Transactional
    public AdminOrderDetailDto changeStatus(Long id, StatusChangeRequest req) {
        CustomerOrder o = load(id);
        if (req.version() != null && req.version() != o.getVersion()) throw ApiException.stale();
        OrderStatus from = o.getStatus();
        OrderStatus to = req.status();
        if (!OrderStatusPolicy.canMove(from, to)) {
            throw new ApiException(HttpStatus.UNPROCESSABLE_CONTENT, "INVALID_STATUS_TRANSITION",
                    "An order can't move from " + from.label() + " to " + to.label() + ".");
        }
        User admin = currentUser.referenceOrNull();
        Instant now = Instant.now();

        if (OrderStatusPolicy.needsDeduction(o.isStockDeducted(), to)) {
            Map<Long, Product> locked = lockProducts(o);
            List<Map<String, Object>> shortages = new ArrayList<>();
            for (OrderItem it : o.getItems()) {
                Product p = locked.get(it.getProduct().getId());
                if (p.getStockQuantity() < it.getQuantity()) {
                    shortages.add(Map.of("productId", p.getId(), "name", p.getName(),
                            "available", p.getStockQuantity(), "required", it.getQuantity()));
                }
            }
            if (!shortages.isEmpty()) {
                throw ApiException.insufficientStock("Not enough stock to confirm this order. Restock or cancel the order.", shortages);
            }
            for (OrderItem it : o.getItems()) {
                Product p = locked.get(it.getProduct().getId());
                p.setStockQuantity(p.getStockQuantity() - it.getQuantity());
                inventoryTx.save(InventoryTransaction.of(p, InventoryTransactionType.ORDER_DEDUCTION, -it.getQuantity(), o,
                        "Order " + o.getOrderNumber() + " confirmed", admin));
            }
            o.setStockDeducted(true);
            o.setConfirmedAt(now);
        }
        if (OrderStatusPolicy.needsRestore(o.isStockDeducted(), to)) {
            Map<Long, Product> locked = lockProducts(o);
            for (OrderItem it : o.getItems()) {
                Product p = locked.get(it.getProduct().getId());
                p.setStockQuantity(p.getStockQuantity() + it.getQuantity());
                inventoryTx.save(InventoryTransaction.of(p, InventoryTransactionType.ORDER_RESTORE, it.getQuantity(), o,
                        "Order " + o.getOrderNumber() + " cancelled", admin));
            }
            o.setStockDeducted(false);
        }
        if (to == OrderStatus.DELIVERED) o.setDeliveredAt(now);
        if (to == OrderStatus.CANCELLED) o.setCancelledAt(now);
        o.setStatus(to);
        o.getHistory().add(OrderStatusHistory.of(o, from, to, TextUtils.plain(req.note()), admin));
        orders.saveAndFlush(o);
        return adminDto(o);
    }

    @Transactional
    public AdminOrderDetailDto updateAdminNote(Long id, String note) {
        CustomerOrder o = load(id);
        o.setAdminNote(TextUtils.plain(note));
        orders.saveAndFlush(o);
        return adminDto(o);
    }

    @Transactional(readOnly = true)
    public WhatsAppLink regenerateMessage(Long id) {
        CustomerOrder o = load(id);
        String message = WhatsAppMessageBuilder.message(o, settings.get(SettingsService.BUSINESS_NAME), settings.get(SettingsService.FOOTER_NOTE));
        String chat = PhoneUtils.toWhatsApp(o.getCustomerWhatsapp() != null ? o.getCustomerWhatsapp() : o.getCustomerPhone());
        return new WhatsAppLink(WhatsAppMessageBuilder.url(chat, message), message);
    }

    // ================================================================== helpers

    private CustomerOrder load(Long id) {
        return orders.findById(id).orElseThrow(() -> ApiException.notFound("Order"));
    }

    /** SELECT … FOR UPDATE on every product of the order, in id order (avoids deadlocks). */
    private Map<Long, Product> lockProducts(CustomerOrder o) {
        List<Long> ids = o.getItems().stream().map(i -> i.getProduct().getId()).sorted().toList();
        return products.lockAllByIdIn(ids).stream().collect(Collectors.toMap(Product::getId, Function.identity()));
    }

    private AdminOrderDetailDto adminDto(CustomerOrder o) {
        String chat = PhoneUtils.toWhatsApp(o.getCustomerWhatsapp() != null ? o.getCustomerWhatsapp() : o.getCustomerPhone());
        return new AdminOrderDetailDto(o.getId(), o.getOrderNumber(), o.getCreatedAt(), o.getStatus(), o.getVersion(),
                DtoMapper.customer(o), o.getCustomerNote(), o.getAdminNote(),
                o.getUser() == null ? null : o.getUser().getId(), o.getUser() == null ? null : o.getUser().getEmail(),
                o.isStockDeducted(), DtoMapper.lines(o), o.getTotalAmount(),
                o.getHistory().stream().map(h -> DtoMapper.history(h, true)).toList(),
                OrderStatusPolicy.allowedNext(o.getStatus()), WhatsAppMessageBuilder.chatUrl(chat));
    }

    private void saveDefaultAddress(Long userId, CustomerOrder o) {
        CustomerAddress a = addresses.findFirstByUser_IdAndDefaultAddressTrue(userId).orElseGet(() -> {
            CustomerAddress n = new CustomerAddress();
            n.setUser(users.getReferenceById(userId));
            n.setDefaultAddress(true);
            return n;
        });
        a.setRecipientName(o.getCustomerName());
        a.setPhone(o.getCustomerPhone());
        a.setAddressLine1(o.getAddressLine1());
        a.setAddressLine2(o.getAddressLine2());
        a.setCity(o.getCity());
        a.setDistrict(o.getDistrict());
        addresses.save(a);
    }

    private String deliveryNote() {
        String n = settings.get(SettingsService.FOOTER_NOTE);
        return n == null ? "Delivery charges and payment will be confirmed via WhatsApp." : n;
    }
}
