package com.anftech.bookstore;

import com.anftech.bookstore.config.AppProperties;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.context.properties.EnableConfigurationProperties;

@SpringBootApplication
@EnableConfigurationProperties(AppProperties.class)
public class AnfTechBookstoreApplication {

    public static void main(String[] args) {
        SpringApplication.run(AnfTechBookstoreApplication.class, args);
    }
}
