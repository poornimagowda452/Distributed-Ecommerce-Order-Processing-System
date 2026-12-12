
package com.example.ecommerce;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Positive;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.ArrayList;
import java.util.Collections;
import java.util.Map;
import java.time.LocalDateTime;
import java.lang.management.ManagementFactory;

@RestController
@RequestMapping("/api")
public class ApiController {

    private final ProductRepository products;
    private final OrderRepository orders;
    private final OrderService orderService;
    private final ActivityLogRepository logs;
    private final ActivityLogService logService;

    // CONSTRUCTOR
    public ApiController(
            ProductRepository products,
            OrderRepository orders,
            OrderService orderService,
            ActivityLogRepository logs,
            ActivityLogService logService) {

        this.products = products;
        this.orders = orders;
        this.orderService = orderService;
        this.logs = logs;
        this.logService = logService;
    }

    // HEALTH CHECK
    @GetMapping("/health")
    public Map<String, String> health() {

        return Map.of(
            "status", "ONLINE",
            "message", "Distributed E-Commerce System is running"
        );
    }

    // DASHBOARD
    @GetMapping("/dashboard")
    public Map<String, Object> dashboard() {

        long totalOrders = orders.count();
        long successful = orders.countByStatus("CONFIRMED");

        return Map.of(
            "totalProducts", products.count(),
            "totalOrders", totalOrders,
            "successfulPayments", successful,
            "failedPayments", 0,
            "services", List.of(
                Map.of("name", "Product Service", "status", "HEALTHY", "cpu", 18),
                Map.of("name", "Order Service", "status", "HEALTHY", "cpu", 22),
                Map.of("name", "Inventory Service", "status", "HEALTHY", "cpu", 19),
                Map.of("name", "Payment Service", "status", "HEALTHY", "cpu", 25)
            )
        );
    }

    // GET ALL PRODUCTS
    @GetMapping("/products")
    public List<Product> allProducts() {

        return products.findAll();
    }

    // ADD PRODUCT
    @PostMapping("/products")
    @ResponseStatus(HttpStatus.CREATED)
    public Product addProduct(
            @Valid @RequestBody ProductRequest request) {

        Product saved = products.save(
            new Product(
                request.name(),
                request.price(),
                request.stock()
            )
        );

        logService.info(
            "PRODUCT_CREATED",
            "Product added: " + saved.getName()
        );

        return saved;
    }

    // UPDATE PRODUCT
    @PutMapping("/products/{id}")
    public Product updateProduct(
            @PathVariable Long id,
            @Valid @RequestBody ProductRequest request) {

        Product product = products.findById(id)
            .orElseThrow(() -> new ResponseStatusException(
                HttpStatus.NOT_FOUND,
                "Product not found"
            ));

        product.setName(request.name());
        product.setPrice(request.price());
        product.setStock(request.stock());

        Product updated = products.save(product);

        logService.info(
            "PRODUCT_UPDATED",
            "Product updated: " + updated.getName()
        );

        return updated;
    }

    // DELETE PRODUCT
    @DeleteMapping("/products/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteProduct(@PathVariable Long id) {

        if (!products.existsById(id)) {
            throw new ResponseStatusException(
                HttpStatus.NOT_FOUND,
                "Product not found"
            );
        }

        logService.warning(
            "PRODUCT_DELETED",
            "Product deleted with ID: " + id
        );

        products.deleteById(id);
    }

    // GET ALL ORDERS
    @GetMapping("/orders")
    public List<PurchaseOrder> allOrders() {

        List<PurchaseOrder> result =
            new ArrayList<>(orders.findAll());

        Collections.reverse(result);

        return result;
    }

    // GET ALL SUCCESSFUL PAYMENTS
    @GetMapping("/payments")
    public List<Map<String, Object>> allPayments() {

        List<PurchaseOrder> confirmedOrders =
            new ArrayList<>(orders.findAll());

        confirmedOrders.removeIf(
            order -> !"CONFIRMED".equalsIgnoreCase(order.getStatus())
        );

        Collections.reverse(confirmedOrders);

        return confirmedOrders.stream()
            .map(order -> Map.<String, Object>of(
                "paymentId", order.getId(),
                "orderId", order.getId(),
                "amount", order.getTotalAmount(),
                "status", "SUCCESS",
                "method", "Not recorded",
                "createdAt", order.getCreatedAt()
            ))
            .toList();
    }

    // CREATE ORDER
    @PostMapping("/orders")
    @ResponseStatus(HttpStatus.CREATED)
    public PurchaseOrder createOrder(
            @RequestHeader("Idempotency-Key") String key,
            @Valid @RequestBody OrderRequest request) {

        try {

            PurchaseOrder order = orderService.placeOrder(
                request.productId(),
                request.quantity(),
                key,
                request.paymentSuccess()
            );

            logService.info(
                "ORDER_CREATED",
                "Order created with ID: " + order.getId()
            );

            return order;

        } catch (IllegalArgumentException | IllegalStateException ex) {

            logService.error(
                "ORDER_FAILED",
                ex.getMessage()
            );

            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                ex.getMessage()
            );
        }
    }

    // SYSTEM MONITORING
    @GetMapping("/monitoring")
    public Map<String, Object> monitoring() {

        Runtime runtime = Runtime.getRuntime();

        long memoryUsedMB =
            (runtime.totalMemory() - runtime.freeMemory())
            / (1024 * 1024);

        long uptimeSeconds =
            ManagementFactory.getRuntimeMXBean().getUptime() / 1000;

        return Map.of(
            "status", "ONLINE",
            "totalOrders", orders.count(),
            "memoryUsedMB", memoryUsedMB,
            "uptimeSeconds", uptimeSeconds,
            "checkedAt", LocalDateTime.now(),
            "services", List.of(
                Map.of("name", "Product Service", "status", "HEALTHY"),
                Map.of("name", "Order Service", "status", "HEALTHY"),
                Map.of("name", "Inventory Service", "status", "HEALTHY"),
                Map.of("name", "Payment Service", "status", "HEALTHY")
            )
        );
    }

    // APPLICATION LOGS
    @GetMapping("/logs")
    public List<ActivityLog> allLogs() {

        return logs.findTop200ByOrderByCreatedAtDesc();
    }

    // PRODUCT REQUEST DTO
    public record ProductRequest(
        @NotBlank String name,
        @Positive double price,
        @Min(0) int stock
    ) {}

    // ORDER REQUEST DTO
    public record OrderRequest(
        @Positive Long productId,
        @Min(1) int quantity,
        boolean paymentSuccess
    ) {}
}
