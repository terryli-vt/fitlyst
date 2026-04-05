# Database Schema / 数据库结构

## Overview / 概述

Fitlyst uses a serverless PostgreSQL database hosted on **Neon**, managed via **Drizzle ORM**.

Fitlyst 使用托管在 **Neon** 上的 Serverless PostgreSQL 数据库，通过 **Drizzle ORM** 进行管理。

---

## Tables / 数据表

### `users`

Managed by NextAuth. Stores authenticated user identity.
由 NextAuth 管理，存储已认证用户的身份信息。

| Column / 字段 | Type / 类型 | Notes / 说明 |
|---|---|---|
| `id` | `text` | Primary key, UUID / 主键，UUID |
| `name` | `text` | Display name / 显示名称 |
| `email` | `text` | Unique, not null / 唯一，非空 |
| `email_verified` | `timestamp` | Email verification time / 邮箱验证时间 |
| `image` | `text` | Avatar URL / 头像链接 |
| `created_at` | `timestamp` | Auto-set on creation / 创建时自动设置 |

---

### `accounts`

Managed by NextAuth. Stores OAuth provider links (e.g. Google).
由 NextAuth 管理，存储 OAuth 提供商关联信息（如 Google）。

| Column / 字段 | Type / 类型 | Notes / 说明 |
|---|---|---|
| `user_id` | `text` | FK → `users.id` (CASCADE) |
| `type` | `text` | Account type / 账号类型 |
| `provider` | `text` | Provider name / 提供商名称 |
| `provider_account_id` | `text` | Provider-side user ID / 提供商用户 ID |
| `refresh_token` | `text` | OAuth refresh token |
| `access_token` | `text` | OAuth access token |
| `expires_at` | `integer` | Token expiry / Token 过期时间 |
| `token_type` | `text` | — |
| `scope` | `text` | — |
| `id_token` | `text` | — |
| `session_state` | `text` | — |

**Primary key / 主键:** `(provider, provider_account_id)`

---

### `user_profiles`

Stores the user's physical stats and preferences collected during onboarding.
存储用户在注册流程中填写的身体数据和偏好设置。

| Column / 字段 | Type / 类型 | Notes / 说明 |
|---|---|---|
| `id` | `text` | Primary key, UUID / 主键，UUID |
| `user_id` | `text` | FK → `users.id` (CASCADE), unique |
| `height` | `real` | cm |
| `weight` | `real` | kg |
| `age` | `integer` | — |
| `gender` | `text` | — |
| `activity_level` | `text` | e.g. `sedentary`, `active` |
| `goal` | `text` | e.g. `lose_weight`, `build_muscle` |
| `goal_priority` | `text` | e.g. `gradual`, `aggressive` |
| `dietary_restrictions` | `text` | JSON array, e.g. `["vegetarian"]` |
| `allergies` | `text` | JSON array, e.g. `["nuts"]` |
| `cuisine_preferences` | `text` | JSON array, e.g. `["asian"]` |
| `updated_at` | `timestamp` | Auto-set / 自动设置 |

---

### `nutrition_results`

Stores the computed nutrition targets derived from the user's profile.
存储根据用户档案计算得出的营养目标。

Calculated using **Mifflin-St Jeor** formula: BMR → TDEE → daily targets.
使用 **Mifflin-St Jeor** 公式计算：BMR → TDEE → 每日营养目标。

| Column / 字段 | Type / 类型 | Notes / 说明 |
|---|---|---|
| `id` | `text` | Primary key, UUID / 主键，UUID |
| `user_id` | `text` | FK → `users.id` (CASCADE), unique |
| `calories` | `integer` | Daily target / 每日热量目标 (kcal) |
| `protein` | `integer` | Daily target / 每日蛋白质目标 (g) |
| `carbs` | `integer` | Daily target / 每日碳水目标 (g) |
| `fat` | `integer` | Daily target / 每日脂肪目标 (g) |
| `bmi` | `real` | Body Mass Index / 体质指数 |
| `bmr` | `real` | Basal Metabolic Rate / 基础代谢率 |
| `updated_at` | `timestamp` | Auto-set / 自动设置 |

---

### `meal_ideas`

Stores AI-generated meal suggestions and daily generation count for rate limiting.
存储 AI 生成的餐食建议，以及用于限流的每日生成次数。

| Column / 字段 | Type / 类型 | Notes / 说明 |
|---|---|---|
| `id` | `text` | Primary key, UUID / 主键，UUID |
| `user_id` | `text` | FK → `users.id` (CASCADE), unique |
| `meals_json` | `text` | Full meal list as JSON string / 完整餐食列表（JSON 字符串） |
| `generated_at` | `timestamp` | Last generation time / 最近生成时间 |
| `daily_count` | `integer` | Generations today / 今日已生成次数（上限 5 次） |
| `last_generated_date` | `text` | `YYYY-MM-DD`, for rate-limit reset / 用于每日限流重置 |

---

## Entity Relationship / 实体关系

```
users (1)
  ├── accounts       (many)  — OAuth provider links / OAuth 提供商关联
  ├── user_profiles  (1:1)   — Physical stats & preferences / 身体数据与偏好
  ├── nutrition_results (1:1)— Computed nutrition targets / 计算所得营养目标
  └── meal_ideas     (1:1)   — AI-generated meals / AI 生成餐食
```

---

## Why `ON DELETE CASCADE` / 为什么使用级联删除

All child tables (`accounts`, `user_profiles`, `nutrition_results`, `meal_ideas`) use `ON DELETE CASCADE` on their `user_id` foreign key.

所有子表（`accounts`、`user_profiles`、`nutrition_results`、`meal_ideas`）的 `user_id` 外键均设置了 `ON DELETE CASCADE`。

**Reasons / 原因：**

1. **Data integrity / 数据完整性**
   Deleting a user without CASCADE would leave orphaned rows — records with a `user_id` pointing to a non-existent user. These orphaned rows waste storage and can cause unexpected bugs.
   如果不使用 CASCADE，删除用户后会留下孤立行——`user_id` 指向不存在用户的记录。这些孤立数据既浪费存储空间，也可能引发难以排查的 Bug。

2. **Single operation / 单次操作完成清理**
   With CASCADE, deleting a row in `users` automatically removes all related rows across every child table. Without it, you would need to manually delete from each table in the correct order before deleting the user.
   使用 CASCADE 后，删除 `users` 中的一行会自动清除所有子表中的关联数据。否则，需要按正确顺序手动逐表删除，既繁琐又容易出错。

3. **GDPR / right to erasure / 数据删除权合规**
   When a user requests account deletion, CASCADE ensures all their personal data (profile, nutrition data, meal history) is removed atomically — important for privacy compliance.
   当用户请求注销账户时，CASCADE 确保其所有个人数据（档案、营养数据、餐食记录）被原子性地一次性清除，有助于满足隐私合规要求。

---

## Migrations / 数据库迁移

Migration files are located in [`drizzle/`](../drizzle/) and managed with **Drizzle Kit**.

迁移文件位于 [`drizzle/`](../drizzle/) 目录，由 **Drizzle Kit** 管理。

```bash
npx drizzle-kit generate   # Generate migration SQL / 生成迁移 SQL
npx drizzle-kit migrate    # Apply migrations / 应用迁移
npx drizzle-kit push       # Directly sync schema (dev only) / 直接同步 schema（仅开发环境）
```
