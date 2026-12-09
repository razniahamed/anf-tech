package com.anftech.bookstore.service;

import com.anftech.bookstore.dto.AdminDtos.SettingDto;
import com.anftech.bookstore.entity.WebsiteSetting;
import com.anftech.bookstore.entity.enums.SettingValueType;
import com.anftech.bookstore.exception.ApiException;
import com.anftech.bookstore.mapper.DtoMapper;
import com.anftech.bookstore.repository.WebsiteSettingRepository;
import com.anftech.bookstore.security.CurrentUser;
import com.anftech.bookstore.service.storage.FileStorageService;
import com.anftech.bookstore.util.TextUtils;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.regex.Pattern;

/** Key/value website settings with a small in-memory cache of the public map (evicted on save). */
@Service
public class SettingsService {

    public static final String WHATSAPP = "contact.whatsapp_number";
    public static final String PHONE = "contact.phone";
    public static final String BUSINESS_NAME = "business.name";
    public static final String FOOTER_NOTE = "order.whatsapp_footer_note";
    public static final String DEFAULT_THRESHOLD = "inventory.default_low_stock_threshold";

    private static final Pattern WA = Pattern.compile("^94\\d{9}$");
    private static final Pattern PHONE_RX = Pattern.compile("^\\+?\\d{9,15}$");
    private static final Pattern EMAIL_RX = Pattern.compile("^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$");

    private final WebsiteSettingRepository repo;
    private final FileStorageService storage;
    private final CurrentUser currentUser;
    private volatile Map<String, String> publicCache;

    public SettingsService(WebsiteSettingRepository repo, FileStorageService storage, CurrentUser currentUser) {
        this.repo = repo;
        this.storage = storage;
        this.currentUser = currentUser;
    }

    @Transactional(readOnly = true)
    public Map<String, String> publicSettings() {
        Map<String, String> cached = publicCache;
        if (cached != null) return cached;
        Map<String, String> map = new LinkedHashMap<>();
        repo.findByPublicSettingTrue().stream()
                .sorted(Comparator.comparing(WebsiteSetting::getKey))
                .forEach(s -> map.put(s.getKey(), s.getValueType() == SettingValueType.IMAGE
                        ? DtoMapper.fileUrl(s.getValue()) : s.getValue()));
        publicCache = map;
        return map;
    }

    @Transactional(readOnly = true)
    public String get(String key) {
        return repo.findById(key).map(WebsiteSetting::getValue).orElse(null);
    }

    @Transactional(readOnly = true)
    public int defaultLowStockThreshold() {
        try {
            String v = get(DEFAULT_THRESHOLD);
            return v == null ? 5 : Integer.parseInt(v.trim());
        } catch (NumberFormatException e) {
            return 5;
        }
    }

    @Transactional(readOnly = true)
    public List<SettingDto> all() {
        return repo.findAll().stream()
                .sorted(Comparator.comparing(WebsiteSetting::getGroupName).thenComparing(WebsiteSetting::getKey))
                .map(s -> new SettingDto(s.getKey(),
                        s.getValueType() == SettingValueType.IMAGE ? DtoMapper.fileUrl(s.getValue()) : s.getValue(),
                        s.getValueType().name(), s.getGroupName(), s.isPublicSetting()))
                .toList();
    }

    @Transactional
    public List<SettingDto> update(Map<String, String> values) {
        for (Map.Entry<String, String> e : values.entrySet()) {
            WebsiteSetting s = repo.findById(e.getKey())
                    .orElseThrow(() -> ApiException.badRequest("Unknown setting: " + e.getKey()));
            if (s.getValueType() == SettingValueType.IMAGE) continue; // images go through the upload endpoint
            String v = TextUtils.trimToNull(e.getValue());
            validate(s, v);
            s.setValue(v);
            s.setUpdatedBy(currentUser.referenceOrNull());
        }
        publicCache = null;
        return all();
    }

    @Transactional
    public List<SettingDto> uploadImage(String key, MultipartFile file) {
        WebsiteSetting s = repo.findById(key).orElseThrow(() -> ApiException.notFound("Setting"));
        if (s.getValueType() != SettingValueType.IMAGE) throw ApiException.badRequest("This setting is not an image.");
        String old = s.getValue();
        s.setValue(storage.storeImage(file, "settings"));
        s.setUpdatedBy(currentUser.referenceOrNull());
        storage.delete(old);
        publicCache = null;
        return all();
    }

    private void validate(WebsiteSetting s, String v) {
        if (v == null) return;
        boolean ok = switch (s.getValueType()) {
            case PHONE -> s.getKey().equals(WHATSAPP) ? WA.matcher(v).matches() : PHONE_RX.matcher(v.replace(" ", "")).matches();
            case EMAIL -> EMAIL_RX.matcher(v).matches();
            case URL -> v.startsWith("https://") || v.startsWith("http://");
            case NUMBER -> v.matches("^\\d{1,6}$");
            case BOOLEAN -> v.equals("true") || v.equals("false");
            case TEXT -> v.length() <= 255;
            case LONG_TEXT -> v.length() <= 10_000;
            case IMAGE -> true;
        };
        if (!ok) {
            String hint = s.getKey().equals(WHATSAPP) ? " Use international format without + (e.g. 94771234567)." : "";
            throw ApiException.badRequest("Invalid value for " + s.getKey() + "." + hint);
        }
    }
}
