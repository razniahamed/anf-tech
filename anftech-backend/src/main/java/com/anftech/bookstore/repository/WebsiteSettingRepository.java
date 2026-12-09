package com.anftech.bookstore.repository;

import com.anftech.bookstore.entity.WebsiteSetting;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface WebsiteSettingRepository extends JpaRepository<WebsiteSetting, String> {

    List<WebsiteSetting> findByPublicSettingTrue();
}