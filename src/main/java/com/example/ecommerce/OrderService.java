package com.example.ecommerce;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class OrderService {
    private final ProductRepository products;
    private final OrderRepository orders;

    public OrderService(ProductRepository products, OrderRepository orders) {
        this.products = products; this.orders = orders;
    }

    @Transactional
    public PurchaseOrder placeOrder(Long productId, int quantity, String key, boolean paymentSuccess) {
        if (key == null || key.isBlank()) throw new IllegalArgumentException("Idempotency-Key header is required");
        var existing = orders.findByIdempotencyKey(key);
        if (existing.isPresent()) return existing.get();
        if (quantity <= 0) throw new IllegalArgumentException("Quantity must be greater than zero");

        Product product = products.findByIdForUpdate(productId)
                .orElseThrow(() -> new IllegalArgumentException("Product not found: " + productId));
        if (product.getStock() < quantity) throw new IllegalArgumentException("Insufficient stock");
        product.setStock(product.getStock() - quantity);

        if (!paymentSuccess) throw new IllegalStateException("Payment failed; inventory reservation rolled back");

        return orders.save(new PurchaseOrder(product.getId(), product.getName(), quantity,
                product.getPrice() * quantity, "CONFIRMED", key));
    }
}
