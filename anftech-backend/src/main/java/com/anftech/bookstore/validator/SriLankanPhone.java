package com.anftech.bookstore.validator;

import com.anftech.bookstore.util.PhoneUtils;
import jakarta.validation.Constraint;
import jakarta.validation.ConstraintValidator;
import jakarta.validation.ConstraintValidatorContext;
import jakarta.validation.Payload;

import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;

/** Valid Sri Lankan mobile number (null/blank allowed – combine with @NotBlank when required). */
@Target({ElementType.FIELD, ElementType.RECORD_COMPONENT, ElementType.PARAMETER})
@Retention(RetentionPolicy.RUNTIME)
@Constraint(validatedBy = SriLankanPhone.Validator.class)
public @interface SriLankanPhone {
    String message() default "Enter a valid Sri Lankan mobile number (e.g. 0771234567).";
    Class<?>[] groups() default {};
    Class<? extends Payload>[] payload() default {};

    class Validator implements ConstraintValidator<SriLankanPhone, String> {
        @Override
        public boolean isValid(String value, ConstraintValidatorContext ctx) {
            return value == null || value.isBlank() || PhoneUtils.isValid(value);
        }
    }
}
