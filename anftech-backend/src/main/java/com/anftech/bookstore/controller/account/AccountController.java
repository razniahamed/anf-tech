package com.anftech.bookstore.controller.account;

import com.anftech.bookstore.dto.AccountDtos.AddressRequest;
import com.anftech.bookstore.dto.AccountDtos.ChangePasswordRequest;
import com.anftech.bookstore.dto.AccountDtos.ProfileDto;
import com.anftech.bookstore.dto.AccountDtos.UpdateProfileRequest;
import com.anftech.bookstore.dto.CartDtos.CartDto;
import com.anftech.bookstore.dto.CartDtos.CartLine;
import com.anftech.bookstore.dto.CartDtos.CartLinesRequest;
import com.anftech.bookstore.dto.CartDtos.QuantityRequest;
import com.anftech.bookstore.dto.OrderDtos.MyOrderDetailDto;
import com.anftech.bookstore.dto.OrderDtos.OrderSummaryDto;
import com.anftech.bookstore.dto.common.PageResponse;
import com.anftech.bookstore.security.CurrentUser;
import com.anftech.bookstore.service.AccountService;
import com.anftech.bookstore.service.CartService;
import com.anftech.bookstore.service.OrderService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/** Registered-customer server cart, profile and order history (06 §4, §5.3). */
@RestController
@RequestMapping("/api")
public class AccountController {

    private final AccountService accounts;
    private final CartService carts;
    private final OrderService orders;
    private final CurrentUser currentUser;

    public AccountController(AccountService accounts, CartService carts, OrderService orders, CurrentUser currentUser) {
        this.accounts = accounts;
        this.carts = carts;
        this.orders = orders;
        this.currentUser = currentUser;
    }

    // ---------- cart
    @GetMapping("/cart")
    public CartDto cart() { return carts.get(me()); }

    @PostMapping("/cart/items")
    public CartDto add(@Valid @RequestBody CartLine line) { return carts.add(me(), line.productId(), line.quantity()); }

    @PutMapping("/cart/items/{itemId}")
    public CartDto update(@PathVariable Long itemId, @Valid @RequestBody QuantityRequest req) {
        return carts.update(me(), itemId, req.quantity());
    }

    @DeleteMapping("/cart/items/{itemId}")
    public CartDto remove(@PathVariable Long itemId) { return carts.remove(me(), itemId); }

    @DeleteMapping("/cart")
    public ResponseEntity<Void> clear() {
        carts.clear(me());
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/cart/merge")
    public CartDto merge(@Valid @RequestBody CartLinesRequest req) { return carts.merge(me(), req.items()); }

    // ---------- profile
    @GetMapping("/account/profile")
    public ProfileDto profile() { return accounts.profile(me()); }

    @PutMapping("/account/profile")
    public ProfileDto updateProfile(@Valid @RequestBody UpdateProfileRequest req) { return accounts.updateProfile(me(), req); }

    @PutMapping("/account/address")
    public ProfileDto address(@Valid @RequestBody AddressRequest req) { return accounts.updateAddress(me(), req); }

    @PutMapping("/account/password")
    public ResponseEntity<Void> password(@Valid @RequestBody ChangePasswordRequest req) {
        accounts.changePassword(me(), req);
        return ResponseEntity.noContent().build();
    }

    // ---------- orders
    @GetMapping("/account/orders")
    public PageResponse<OrderSummaryDto> myOrders(@RequestParam(defaultValue = "0") int page,
                                                  @RequestParam(defaultValue = "10") int size) {
        return orders.myOrders(me(), page, size);
    }

    @GetMapping("/account/orders/{orderNumber}")
    public MyOrderDetailDto myOrder(@PathVariable String orderNumber) { return orders.myOrder(me(), orderNumber); }

    private Long me() { return currentUser.requireId(); }
}
