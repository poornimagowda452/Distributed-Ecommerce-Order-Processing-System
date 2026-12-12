package com.example.ecommerce;

import org.springframework.stereotype.Service;

@Service
public class ActivityLogService {

    private final ActivityLogRepository repository;

    public ActivityLogService(ActivityLogRepository repository) {
        this.repository = repository;
    }

    public void info(String event, String message) {
        save("INFO", event, message);
    }

    public void warning(String event, String message) {
        save("WARNING", event, message);
    }

    public void error(String event, String message) {
        save("ERROR", event, message);
    }

    private void save(String level, String event, String message) {
        repository.save(new ActivityLog(level, event, message));
    }
}