# Fernside – a three-tier microservice shop

```
Browser ──► [ Presentation ]      nginx: serves the web page, routes /api/*
                 │
                 ├─► [ Application ] product-service  (Node/Express, :4001)  GET /products, /products/:id
                 └─► [ Application ] order-service    (Node/Express, :4002)  POST /orders, GET /orders/:id
                                          │  asks product-service for real prices and stock
                                          ▼
                       [ Data ] PostgreSQL: products_db  +  orders_db  (one database per service)
```

## Run it
Requires Docker with Compose.

    docker compose up --build
    open http://localhost:8080

Stop with Ctrl+C. `docker compose down -v` also deletes the database volume.

## Try the APIs directly
    curl localhost:8080/api/products
    curl -X POST localhost:8080/api/orders -H 'Content-Type: application/json' \
      -d '{"customer":{"name":"Asha","email":"asha@example.com"},"items":[{"productId":1,"quantity":2}]}'
    curl localhost:8080/api/orders/1

## Design notes
- Three Docker networks (web, app, data) enforce the tiers: the browser-facing nginx cannot reach the database, and the database is not published to your host.
- Each service owns its own database. The order service never reads `products_db`; it calls the product service over HTTP.
- Prices are recomputed on the server from the product service, so a modified browser cannot change what it pays.
- Order lines store a snapshot of product name and price.

## Good next steps
- Decrement stock when an order is placed (needs a saga or outbox so both services stay consistent).
- User accounts and login (a new `user-service`), payments, order history page.
- Replace hard-coded Postgres credentials with Docker secrets and add a proper API gateway (Kong, Traefik).
