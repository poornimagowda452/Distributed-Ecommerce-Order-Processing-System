package com.example.ecommerce;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "activity_logs")
public class ActivityLog {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String level;
    private String event;

    @Column(length = 1000)
    private String message;

    private LocalDateTime createdAt;

    protected ActivityLog() {}

    public ActivityLog(String level, String event, String message) {
        this.level = level;
        this.event = event;
        this.message = message;
        this.createdAt = LocalDateTime.now();
    }

    public Long getId() { return id; }
    public String getLevel() { return level; }
    public String getEvent() { return event; }
    public String getMessage() { return message; }
    public LocalDateTime getCreatedAt() { return createdAt; }
}