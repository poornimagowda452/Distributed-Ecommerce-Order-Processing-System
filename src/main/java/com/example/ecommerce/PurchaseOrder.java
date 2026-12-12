package com.example.ecommerce;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "orders", uniqueConstraints = @UniqueConstraint(columnNames = "idempotencyKey"))
public class PurchaseOrder {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) private Long id;
    private Long productId;
    private String productName;
    private int quantity;
    private double totalAmount;
    private String status;
    @Column(nullable = false) private String idempotencyKey;
    private LocalDateTime createdAt;

    protected PurchaseOrder() {}
    public PurchaseOrder(Long productId, String productName, int quantity, double totalAmount,
                         String status, String idempotencyKey) {
        this.productId=productId; this.productName=productName; this.quantity=quantity;
        this.totalAmount=totalAmount; this.status=status; this.idempotencyKey=idempotencyKey;
        this.createdAt=LocalDateTime.now();
    }
    public Long getId(){return id;}
    public Long getProductId(){return productId;}
    public String getProductName(){return productName;}
    public int getQuantity(){return quantity;}
    public double getTotalAmount(){return totalAmount;}
    public String getStatus(){return status;}
    public String getIdempotencyKey(){return idempotencyKey;}
    public LocalDateTime getCreatedAt(){return createdAt;}
}
