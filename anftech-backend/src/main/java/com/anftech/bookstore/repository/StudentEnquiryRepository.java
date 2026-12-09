package com.anftech.bookstore.repository;

import com.anftech.bookstore.entity.StudentEnquiry;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.List;
import java.util.Optional;

public interface StudentEnquiryRepository extends JpaRepository<StudentEnquiry, Long> {

    boolean existsByWhatsappNumber(String whatsappNumber);

    Optional<StudentEnquiry> findByVisitorTokenHash(String visitorTokenHash);

    @Query("""
            select e from StudentEnquiry e
            where (:q is null or lower(e.studentName) like lower(concat('%', :q, '%'))
                   or e.whatsappNumber like concat('%', :q, '%'))
              and (:location is null or lower(e.location) = lower(:location))""")
    Page<StudentEnquiry> search(String q, String location, Pageable pageable);

    @Query("select distinct e.location from StudentEnquiry e order by e.location")
    List<String> distinctLocations();
}
