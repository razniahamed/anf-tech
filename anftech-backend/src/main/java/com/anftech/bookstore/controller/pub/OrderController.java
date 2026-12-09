package com.anftech.bookstore.controller.pub;

import com.anftech.bookstore.dto.CartDtos.CartDto;
import com.anftech.bookstore.dto.CartDtos.CartLinesRequest;
import com.anftech.bookstore.dto.OrderDtos.PlaceOrderRequest;
import com.anftech.bookstore.dto.OrderDtos.PlacedOrderDto;
import com.anftech.bookstore.entity.enums.RoleCode;
import com.anftech.bookstore.security.AppUserPrincipal;
import com.anftech.bookstore.security.CurrentUser;
import com.anftech.bookstore.service.CartService;
import com.anftech.bookstore.service.OrderService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/** Guest cart validation and order placement (06 §4, §5.1). */
@RestController
@RequestMapping("/api")
public class OrderController {

    private final OrderService orders;
    private final CartService carts;
    private final CurrentUser currentUser;

    public OrderController(OrderService orders, CartService carts, CurrentUser currentUser) {
        this.orders = orders;
        this.carts = carts;
        this.currentUser = currentUser;
    }

    @PostMapping("/cart/validate")
    public CartDto validate(@Valid @RequestBody CartLinesRequest req) {
        return carts.validate(req.items());
    }

    @PostMapping("/orders")
    @ResponseStatus(HttpStatus.CREATED)
    public PlacedOrderDto place(@Valid @RequestBody PlaceOrderRequest req) {
        // only customer accounts are linked to orders; staff testing the shop place a guest order
        Long userId = currentUser.principal().filter(p -> p.role() == RoleCode.CUSTOMER)
                .map(AppUserPrincipal::id).orElse(null);
        return orders.place(req, userId);
    }
}
