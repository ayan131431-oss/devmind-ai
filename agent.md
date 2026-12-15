# DevMind AI — Agent & Developer Guide

এই ফাইলটি **DevMind AI** প্রজেক্টে কাজ করা সব AI Agent ও ডেভেলপারের জন্য মূল নির্দেশিকা।

---

## ১. প্রজেক্ট ওভারভিউ ও ডকুমেন্টস

**DevMind AI** একটি **Multi-Agent AI Software Development Team** প্ল্যাটফর্ম। যেকোনো বড় পরিবর্তনের আগে নিচের ডকুমেন্টগুলো দেখে নিন:
- [IDEA.md](file:///d:/DevMind%20AI/IDEA.md) — মূল ধারণা ও রোডম্যাপ
- [Architecture.md](file:///d:/DevMind%20AI/Architecture.md) — সিস্টেম আর্কিটেকচার
- [Prd.md](file:///d:/DevMind%20AI/Prd.md) — প্রোডাক্ট রিকোয়ারমেন্ট ও Acceptance Criteria
- [database_schema.md](file:///d:/DevMind%20AI/database_schema.md) — PostgreSQL + `pgvector` Prisma Schema
- [API-spec.md](file:///d:/DevMind%20AI/API-spec.md) — REST ও WebSocket API স্পেসিফিকেশন

---

## ২. Tech Stack & Monorepo

- **Language:** TypeScript (Strict Mode, ESM `NodeNext`)
- **Database:** PostgreSQL 16+ (`pgvector` + `JSONB`) via Prisma (`@devmind/database`)
- **Validation:** Zod (`@devmind/shared`)
- **API:** Express + Pino (`@devmind/api`)
- **Workspaces:** `apps/*` এবং `packages/*`

---

## ৩. কোডিং ও সিকিউরিটি নিয়মাবলি

1. **Strict TypeScript:** `any` এড়িয়ে চলুন; সব ইনপুট/আউটপুট **Zod** দিয়ে ভ্যালিডেট করুন।
2. **Multi-tenancy:** প্রতিটি ডেটাবেস কোয়েরিতে `organizationId` ফিল্টার নিশ্চিত করুন।
3. **Secret Isolation:** `.env`, API Key বা টোকেন কখনো লগ, মেমোরি বা AI Context-এ রাখবেন না।
4. **Bounded Execution:** প্রতিটি Agent লুপে `maxRetries`, `maxTokens` ও `timeoutMs` সীমা মেনে চলুন।
5. **Safe Commands:** `rm -rf`, `git push --force`, `DROP TABLE` ইত্যাদি বিপজ্জনক কমান্ড কখনো চালাবেন না।

---

## ৪. দরকারি কমান্ডসমূহ

```bash
# সব প্যাকেজ ইনস্টল ও বিল্ড
npm install
npm run build

# Prisma Client জেনারেট ও মাইগ্রেশন
npm run db:generate
npm run db:migrate

# API সার্ভার চালানো (Local)
npm run dev:api

# টেস্ট চালানো
npm test
```
