package com.anftech.bookstore.service;

import com.anftech.bookstore.entity.CustomerOrder;
import com.anftech.bookstore.entity.OrderItem;
import com.anftech.bookstore.util.TextUtils;

import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.List;

/** Builds the order text and wa.me Click-to-Chat URL (06 §5.1). No API, no message sending by the server. */
public final class WhatsAppMessageBuilder {

    /** Keep the full URL comfortably below ~4,000 characters (risk T1). */
    private static final int MAX_MESSAGE_CHARS = 2_500;

    private WhatsAppMessageBuilder() {}

    public static String message(CustomerOrder o, String businessName, String footerNote) {
        List<String> lines = new ArrayList<>();
        lines.add("*New Order – " + (businessName == null ? "ANF TECH" : businessName) + "*");
        lines.add("Order Ref: " + o.getOrderNumber());
        lines.add("");
        lines.add("*Customer*");
        lines.add("Name: " + o.getCustomerName());
        lines.add("Phone: " + o.getCustomerPhone());
        if (o.getCustomerWhatsapp() != null && !o.getCustomerWhatsapp().equals(o.getCustomerPhone())) {
            lines.add("WhatsApp: " + o.getCustomerWhatsapp());
        }
        StringBuilder addr = new StringBuilder(o.getAddressLine1());
        if (o.getAddressLine2() != null) addr.append(", ").append(o.getAddressLine2());
        addr.append(", ").append(o.getCity()).append(", ").append(o.getDistrict()).append(" District");
        lines.add("Address: " + addr);
        lines.add("");
        lines.add("*Items*");
        int i = 1;
        for (OrderItem it : o.getItems()) {
            lines.add(i++ + ". " + it.getProductName());
            lines.add("   " + it.getQuantity() + " × " + TextUtils.lkr(it.getUnitPrice()) + " = " + TextUtils.lkr(it.computeLineTotal()));
        }
        lines.add("");
        lines.add("*Total: " + TextUtils.lkr(o.getTotalAmount()) + "*");
        if (o.getCustomerNote() != null) {
            String note = o.getCustomerNote();
            lines.add("Note: " + (note.length() > 200 ? note.substring(0, 200) + "…" : note));
        }
        lines.add(footerNote == null ? "Delivery charges and payment will be confirmed via WhatsApp." : footerNote);
        String text = String.join("\n", lines);
        if (text.length() > MAX_MESSAGE_CHARS) {
            // never drop items: shorten long product names instead
            text = text.replaceAll("(?m)^(\\d+\\. .{60}).+$", "$1…");
        }
        return text;
    }

    public static String url(String whatsappNumber, String message) {
        String encoded = URLEncoder.encode(message, StandardCharsets.UTF_8).replace("+", "%20");
        return "https://wa.me/" + whatsappNumber + "?text=" + encoded;
    }

    /** Admin "Chat on WhatsApp" link to the customer (no pre-filled text). */
    public static String chatUrl(String internationalDigits) {
        return internationalDigits == null ? null : "https://wa.me/" + internationalDigits;
    }
}
