# Distributed E-Commerce Order Processing System — Dashboard Edition

This ZIP includes a Java 17 + Spring Boot application and a dark dashboard frontend styled to match the reference screenshot. The dashboard is served by Spring Boot at `http://localhost:8080`.

## Requirements
- JDK 17+
- Apache Maven 3.9+
- Internet connection for the first Maven build (to download dependencies)

## Run on Windows CMD
1. Extract `Distributed_Ecommerce_Dashboard.zip`.
2. Open the extracted `Distributed_Ecommerce_Dashboard` folder.
3. Click the File Explorer address bar, type `cmd`, and press Enter.
4. Run:
   ```bat
   java -version
   mvn -version
   mvn spring-boot:run
   ```
5. Open this URL in your browser:
   `http://localhost:8080`

Keep the CMD window open while using the application. Press `Ctrl+C` to stop it.

## Dashboard features
- Dark e-commerce dashboard layout.
- Live metrics fetched from the Spring Boot REST API.
- Product, order, inventory, and payment service health cards.
- 24-hour order trend visualization.
- Recent orders and product inventory.
- Place Test Order modal with success and simulated payment failure.
- Dashboard refreshes from the backend every 5 seconds.

## API endpoints
- `GET /api/health`
- `GET /api/dashboard`
- `GET /api/products`
- `POST /api/products`
- `GET /api/orders`
- `POST /api/orders`

Example order (from a second CMD window):
```bat
curl -X POST http://localhost:8080/api/orders -H "Content-Type: application/json" -H "Idempotency-Key: cmd-order-001" -d "{\"productId\":1,\"quantity\":1,\"paymentSuccess\":true}"
```

## Database
The application uses a persistent local H2 database in `./data`. H2 console:
`http://localhost:8080/h2-console`
JDBC URL: `jdbc:h2:file:./data/ecommerce-db`
Username: `sa`
Password: (blank)

## Important scope note
This is a runnable single Spring Boot application that demonstrates the dashboard, REST APIs, order workflow, inventory locking, idempotency, and transaction rollback for simulated payment failures. The service health cards and CPU values are demonstration metrics; the project does not yet deploy separate microservices or integrate Kafka, Redis, Docker, or a real payment gateway.
