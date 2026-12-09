package com.anftech.bookstore.entity.enums;

/** Order workflow, in forward order. DELIVERED and CANCELLED are final (05 §7). */
public enum OrderStatus {
    PENDING("Pending"),
    CONTACTED("Contacted"),
    CONFIRMED("Confirmed"),
    PROCESSING("Processing"),
    READY_FOR_DELIVERY("Ready for Delivery"),
    DELIVERED("Delivered"),
    CANCELLED("Cancelled");

    private final String label;

    OrderStatus(String label) { this.label = label; }

    public String label() { return label; }

    public boolean isFinal() { return this == DELIVERED || this == CANCELLED; }

    /** CONFIRMED or any later non-cancelled status: stock must have been deducted. */
    public boolean requiresStockDeducted() {
        return this != CANCELLED && ordinal() >= CONFIRMED.ordinal();
    }
}
