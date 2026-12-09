package com.anftech.bookstore.service.storage;

import org.springframework.web.multipart.MultipartFile;

/** Abstraction over image storage so local disk can later be swapped for S3-compatible storage. */
public interface FileStorageService {

    /**
     * Validates (JPG/PNG/WebP by magic bytes, ≤ 5 MB) and stores the image under {@code folder}.
     * @return relative path such as {@code products/42/9f1c…e2.webp}
     */
    String storeImage(MultipartFile file, String folder);

    void delete(String relativePath);
}
