package com.anftech.bookstore.util;

import java.util.regex.Pattern;

/** Sri Lankan mobile numbers: accepts 07XXXXXXXX, 7XXXXXXXX, +947XXXXXXXX, 947XXXXXXXX. */
public final class PhoneUtils {

    public static final Pattern SL_MOBILE = Pattern.compile("^(?:\\+94|94|0)?7\\d{8}$");

    private PhoneUtils() {}

    public static boolean isValid(String raw) {
        return raw != null && SL_MOBILE.matcher(clean(raw)).matches();
    }

    /** Normalises to +947XXXXXXXX (or returns null for blank input). */
    public static String normalize(String raw) {
        if (raw == null || raw.isBlank()) return null;
        String c = clean(raw);
        if (!SL_MOBILE.matcher(c).matches()) throw new IllegalArgumentException("Invalid Sri Lankan mobile number");
        String last9 = c.substring(c.length() - 9);
        return "+94" + last9;
    }

    /** wa.me wants international digits without '+', e.g. 94771234567. */
    public static String toWhatsApp(String raw) {
        String n = normalize(raw);
        return n == null ? null : n.substring(1);
    }

    private static String clean(String raw) {
        return raw.replaceAll("[\\s-]", "");
    }
}
