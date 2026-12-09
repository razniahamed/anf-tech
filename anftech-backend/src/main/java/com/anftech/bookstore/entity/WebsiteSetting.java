package com.anftech.bookstore.entity;

import com.anftech.bookstore.entity.enums.SettingValueType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import org.hibernate.annotations.UpdateTimestamp;

import java.time.Instant;

@Entity
@Table(name = "website_settings")
public class WebsiteSetting {

    @Id
    @Column(name = "setting_key", length = 80)
    private String key;

    @Column(name = "setting_value", columnDefinition = "text")
    private String value;

    @Enumerated(EnumType.STRING)
    @Column(name = "value_type", nullable = false, length = 20)
    private SettingValueType valueType;

    @Column(name = "group_name", nullable = false, length = 40)
    private String groupName;

    @Column(name = "is_public", nullable = false)
    private boolean publicSetting;

    @UpdateTimestamp
    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "updated_by")
    private User updatedBy;

    public String getKey() { return key; }
    public String getValue() { return value; }
    public void setValue(String value) { this.value = value; }
    public SettingValueType getValueType() { return valueType; }
    public String getGroupName() { return groupName; }
    public boolean isPublicSetting() { return publicSetting; }
    public Instant getUpdatedAt() { return updatedAt; }
    public void setUpdatedBy(User updatedBy) { this.updatedBy = updatedBy; }
}
