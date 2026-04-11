# GitHub Release Subscription API

API service that allows users to subscribe to email notifications about new releases of GitHub repositories.

---

## 🚀 Features

* Subscribe to GitHub repository releases (`owner/repo`)
* Automatic validation via GitHub API
* Background scanner checks for new releases
* Email notifications for new releases
* Rate limit handling (GitHub API)
* Pagination, filtering, sorting
* Docker-ready (coming soon)

---

## 🏗 Architecture

Monolithic service with clear separation of concerns:

* **API layer** — Express controllers & routes
* **Service layer** — business logic
* **GitHub client** — external API integration
* **Scanner** — background job (cron-like)
* **Email service** — notification delivery
* **Database** — PostgreSQL via Prisma

---

## 📂 Project Structure

```
src/
  modules/
    subscriptions/
    scanner/
    notifier/
  clients/
    github.client.ts
  db/
    prisma.ts
  routes/
  middleware/
  shared/

docs/
  swagger.yaml

prisma/
  schema.prisma
```

---

## ⚙️ Environment Variables

Create `.env` file:

```
PORT=3000

DATABASE_URL=postgresql://user:password@localhost:5432/db

GITHUB_TOKEN=your_github_token

EMAIL_HOST=smtp.example.com
EMAIL_PORT=587
EMAIL_USER=your_email
EMAIL_PASS=your_password
EMAIL_FROM="Release Notifier <no-reply@example.com>"
```

---

## 📦 Installation

```bash
npm install
```

---

## 🧪 Run in development

```bash
npm run dev
```

---

## 🗄 Database

Run migration:

```bash
npx prisma migrate dev
```

---

## 📖 API Documentation

Swagger file:

```
docs/swagger.yaml
```

You can open it in:

👉 https://editor.swagger.io

---

## 🔌 API Endpoints

### Create subscription

```
POST /api/v1/subscriptions
```

Body:

```json
{
  "email": "user@example.com",
  "repository": "owner/repo"
}
```

---

### Get subscriptions

```
GET /api/v1/subscriptions
```

Query params:

* email
* repository
* limit
* offset
* sortBy
* order

---

### Delete subscription

```
DELETE /api/v1/subscriptions/:id
```

---

## 🔄 How it works

1. User creates subscription
2. Service validates repository via GitHub API
3. Repository is stored in database
4. Background scanner runs every few minutes
5. Scanner checks latest releases from GitHub
6. If new release detected:

   * compares with `lastSeenTag`
   * sends email to all subscribers
   * updates repository state

---

## ⚠️ Error Handling

* `400` — invalid input
* `404` — repository not found
* `409` — subscription already exists
* `429` — GitHub rate limit exceeded
* `500` — internal error

---

## 🔒 Security

* API key support (optional)
* Environment-based configuration

---

## 🧠 Design Decisions

* **Repositories stored separately** to avoid duplicate GitHub requests
* **Scanner works per repository**, not per subscription (performance optimization)
* **Rate limit handling** prevents API abuse
* **Email sending is fault-tolerant** (one failure does not break process)
* **Transaction usage** ensures data consistency

---

## 🚧 Future Improvements

* Docker setup (docker-compose)
* Retry strategy for email sending
* Batch processing for large datasets
* Prometheus metrics
* API authentication

---

## 👨‍💻 Author

Backend Developer Test Assignment
Built with focus on clean architecture and production-ready patterns.
