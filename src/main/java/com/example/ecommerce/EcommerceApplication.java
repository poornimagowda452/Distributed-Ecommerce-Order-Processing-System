package com.example.ecommerce;

import org.springframework.boot.CommandLineRunner;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.context.annotation.Bean;

@SpringBootApplication
public class EcommerceApplication {
    public static void main(String[] args) {
        SpringApplication.run(EcommerceApplication.class, args);
    }

    @Bean
    CommandLineRunner seedData(ProductRepository products) {
        return args -> {
            if (products.count() == 0) {
                products.save(new Product("Wireless Earbuds", 2499.00, 40));
                products.save(new Product("Laptop", 65000.00, 12));
                products.save(new Product("Smart Watch", 4999.00, 25));
                products.save(new Product("Mechanical Keyboard", 3499.00, 30));
                products.save(new Product("Laptop Sleeve", 899.00, 50));
                products.save(new Product("Wireless Mouse", 1299.00, 35));
            }
        };
    }
}
