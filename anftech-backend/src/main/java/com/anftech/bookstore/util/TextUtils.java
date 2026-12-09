package com.anftech.bookstore.util;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.text.DecimalFormat;
import java.text.DecimalFormatSymbols;
import java.text.Normalizer;
import java.util.Locale;

/** Small helpers: slugs, plain-text sanitising, LKR formatting. */
public final class TextUtils {

    private TextUtils() {}

    /** "Grade 10 Mathematics – Unit 01" → "grade-10-mathematics-unit-01". Non-Latin text falls back to "item". */
    public static String slugify(String input) {
        if (input == null) return "item";
        String s = Normalizer.normalize(input, Normalizer.Form.NFD)
                .replaceAll("\\p{M}", "")
                .toLowerCase(Locale.ROOT)
                .replaceAll("[^a-z0-9]+", "-")
                .replaceAll("(^-+|-+$)", "");
        if (s.length() > 200) s = s.substring(0, 200).replaceAll("-+$", "");
        return s.isEmpty() ? "item" : s;
    }

    /** Strips HTML tags and trims; keeps line breaks. Returns null for blank input. */
    public static String plain(String input) {
        if (input == null) return null;
        String s = input.replaceAll("<[^>]*>", "").replace("\r\n", "\n").trim();
        return s.isEmpty() ? null : s;
    }

    public static String trimToNull(String input) {
        if (input == null) return null;
        String s = input.trim();
        return s.isEmpty() ? null : s;
    }

    /** 1300 → "Rs. 1,300.00" */
    public static String lkr(BigDecimal amount) {
        DecimalFormat f = new DecimalFormat("#,##0.00", DecimalFormatSymbols.getInstance(Locale.ENGLISH));
        return "Rs. " + f.format(amount.setScale(2, RoundingMode.HALF_UP));
    }
}
