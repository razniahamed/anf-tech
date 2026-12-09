package com.anftech.bookstore.entity.enums;

public enum StockStatus {
    IN_STOCK, LOW_STOCK, OUT_OF_STOCK;
    public static StockStatus of(int stock, int threshold) {
        if (stock <= 0) return OUT_OF_STOCK;
        return stock <= threshold ? LOW_STOCK : IN_STOCK;
    }
}
