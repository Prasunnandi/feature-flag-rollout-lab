# Feature Flag Rollout Lab & Guardrail Safety Engine

[![Build Status](https://img.shields.io/badge/build-passing-brightgreen.svg)]()
[![Canary Engine](https://img.shields.io/badge/Canary_Rollout-Gradual_Gating-blue.svg)]()
[![Circuit Breaker](https://img.shields.io/badge/Circuit_Breaker-Automated_Killswitch-rose.svg)]()
[![License](https://img.shields.io/badge/license-MIT-blue.svg)]()
[![Docker](https://img.shields.io/badge/docker-ready-0ea5e9.svg)]()

> Dynamic feature gating and canary release lab for product managers and platform engineering teams. Supports hash-bucket percentage rollouts, user cohort segmentation, live p99 latency & error guardrails, and sub-second automated killswitch circuit breakers.

---

## 📸 Platform Dashboard

![Feature Flag Rollout Lab Dashboard](docs/screenshots/dashboard.png)

---

## ⚡ Core Product Capabilities

- **Dynamic Percentage Canary Allocation:** Gradually ramp traffic from 0% canary to 10%, 25%, 50%, and 100% GA with zero application restarts.
- **Automated Circuit-Breaker Killswitch:** Continuously tracks p99 latency and 5xx HTTP error rates; automatically shuts off broken features to protect core revenue.
- **User Cohort Targeting:** Segregates rollout groups into Internal Dogfooders, Opt-in Beta VIPs, and Regional AWS Tenants.
- **Conversion Impact Correlation:** Quantifies statistical conversion lift alongside infrastructure performance metrics.

---

## 🏗️ Architecture & Rollout Pipeline

```mermaid
flowchart LR
    A[Incoming User Request] --> B[Edge Evaluation Engine\nMurmurHash3 Bucketing]
    B --> C{Flag Percentage Check\n& Cohort Filter}
    C -->|Included| D[Render V3 Express Checkout]
    C -->|Excluded| E[Fallback Baseline V2]
    D --> F[Guardrail Telemetry Sentinel]
    F -->|p99 > 350ms or 5xx > 1%| G[⚡ Automated Killswitch Engaged\nRollout Drop to 0%]
```

---

## 📊 Dataset Benchmark Reference

Bundled benchmark dataset located at `data/kaggle_feature_flag_rollout_metrics.csv`:

| Flag Key | Feature Name | Rollout % | Cohort | Status | p99 Latency | Error Rate | Conversion Lift |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `checkout_v3_one_click` | One-Click Express Checkout | 25% | Beta_VIP | `CANARY_ACTIVE` | 145ms | 0.02% | +7.4% |
| `ai_smart_search_rerank` | AI Neural Search Reranker | 10% | US_East_Tenants | `CANARY_ACTIVE` | 310ms | 0.48% | +12.1% |
| `instant_payout_stripe` | Stripe Instant Payouts | 50% | All_Users | `GA_HEALTHY` | 88ms | 0.01% | +5.2% |
| `realtime_collaborative_cursor` | Multiplayer Cursors | 0% | Internal | `KILLSWITCH_TRIPPED` | 940ms | 3.85% | -14.2% |
| `modern_dashboard_redesign` | NextGen Analytics UI | 100% | All_Users | `GA_HEALTHY` | 64ms | 0.00% | +8.9% |

---

## 🚀 Quickstart Guide

### Option 1: Docker Compose

```bash
git clone https://github.com/Prasunnandi/feature-flag-rollout-lab.git
cd feature-flag-rollout-lab
docker-compose up --build
```
- Web Dashboard: `http://localhost:3000`
- REST API: `http://localhost:8000`

### Option 2: Local Development

```bash
# 1. Start Backend API
cd backend
npm install
npm run dev

# 2. Start React Dashboard
cd ../frontend
npm install
npm run dev
```

---

## 🛠️ API Reference

- `GET /api/flags` - Retrieves all registered flags, rollout percentages, and guardrail health.
- `POST /api/flags/:flagKey/rollout` - Adjusts traffic percentage dynamically.
- `POST /api/flags/:flagKey/killswitch` - Triggers instant emergency killswitch to 0%.
- `GET /api/cohorts` - Returns targeted customer cohort segments.

---

## 📄 License

MIT © [Prasun Nandi](https://github.com/Prasunnandi)
