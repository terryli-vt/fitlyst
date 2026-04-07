# 测试文档

## 测试框架配置

本项目使用 **Vitest** 作为测试框架，配置文件为 `vitest.config.mts`。

### 依赖

- `vitest` — 测试运行器
- `@vitejs/plugin-react` — React 支持

### 配置要点

| 配置项 | 值 | 说明 |
|---|---|---|
| environment | `node` | 测试运行环境 |
| include | `src/**/*.test.{ts,tsx}`, `src/**/*.spec.{ts,tsx}` | 测试文件匹配规则 |
| alias | `@` → `./src` | 与项目路径别名保持一致 |

### npm scripts

| 命令 | 说明 |
|---|---|
| `npm test` | watch 模式，文件修改后自动重跑 |
| `npm run test:run` | 单次运行全部测试 |

### 更多运行方式

```bash
# 运行单个文件
npx vitest run --config vitest.config.mts src/lib/units.test.ts

# 按名称匹配运行
npx vitest run --config vitest.config.mts -t "weightToKg"

# 详细输出
npx vitest run --config vitest.config.mts --reporter verbose
```

---

## 测试文件总览

| 测试文件 | 源文件 | 测试数 |
|---|---|---|
| `src/lib/units.test.ts` | `src/lib/units.ts` | 23 |
| `src/features/onboarding/utils/calculateNutrition.test.ts` | `src/features/onboarding/utils/calculateNutrition.ts` | 39 |

**总计：62 个测试**

---

## 1. 单位换算 — `src/lib/units.test.ts`

测试 `heightToCm` 和 `weightToKg` 两个函数的正确性和边界情况。

### 1.1 heightToCm（身高转厘米）

| Case | 说明 | 类型 |
|---|---|---|
| passes through cm values | cm 单位直接返回数值 | 正常 |
| converts feet + inches to cm | 英尺+英寸正确换算（5'10" → 177.8cm） | 正常 |
| converts feet only (no inches) | 只传英尺、不传英寸 | 正常 |
| converts feet with explicit 0 inches | 英寸为 "0" 的情况 | 边界 |
| handles decimal cm values | 小数 cm（170.5） | 正常 |
| handles decimal feet and inches | 小数英尺和英寸（5.5'3.5"） | 正常 |
| returns 0 for empty string | 空字符串返回 0 | 边界 |
| returns 0 for non-numeric input | 非数字字符串（"abc"）返回 0 | 边界 |
| returns 0 for non-numeric ft input | 英尺和英寸都是非数字 | 边界 |
| returns 0 for zero value in cm | "0" → 0 | 边界 |
| returns 0 for zero feet and zero inches | "0" ft + "0" in → 0 | 边界 |
| allows negative values (no validation) | "-5" cm → -5（函数不做校验） | Corner |
| allows negative feet (no validation) | "-5" ft → 负数（函数不做校验） | Corner |

### 1.2 weightToKg（体重转公斤）

| Case | 说明 | 类型 |
|---|---|---|
| passes through kg values | kg 单位直接返回数值 | 正常 |
| converts lb to kg | 磅正确换算为公斤 | 正常 |
| handles decimal values | 小数 kg（70.5） | 正常 |
| converts decimal lb to kg | 小数磅换算 | 正常 |
| returns 0 for empty string | 空字符串返回 0 | 边界 |
| returns 0 for non-numeric input | 非数字字符串返回 0 | 边界 |
| returns 0 for zero kg | "0" kg → 0 | 边界 |
| returns 0 for zero lb | "0" lb → 0 | 边界 |
| allows negative values (no validation) | "-10" kg → -10（函数不做校验） | Corner |
| allows negative lb (no validation) | "-10" lb → 负数（函数不做校验） | Corner |

---

## 2. 营养计算 — `src/features/onboarding/utils/calculateNutrition.test.ts`

测试 `calculateNutritionFromMetric`（核心计算）和 `calculateNutrition`（字符串包装器）。

### 2.1 BMR 计算（Mifflin-St Jeor 公式）

| Case | 说明 | 类型 |
|---|---|---|
| calculates male BMR correctly | 男性：10×80 + 6.25×180 - 5×25 + 5 = 1805 | 正常 |
| calculates female BMR correctly | 女性：10×60 + 6.25×165 - 5×30 - 161 = 1320 | 正常 |

### 2.2 BMI 计算

| Case | 说明 | 类型 |
|---|---|---|
| calculates BMI correctly | 80 / 1.8² ≈ 24.7 | 正常 |

### 2.3 TDEE 计算（活动系数）

| Case | 说明 | 类型 |
|---|---|---|
| applies sedentary multiplier (1.2) | 久坐 | 正常 |
| applies light multiplier (1.375) | 轻度运动 | 正常 |
| applies moderate multiplier (1.55) | 中等运动量 | 正常 |
| applies active multiplier (1.725) | 高频运动 | 正常 |
| applies very_active multiplier (1.9) | 运动员级 | 正常 |
| defaults to sedentary for unknown level | 未知活动等级回退为久坐 | 边界 |
| empty string activityLevel falls back to sedentary | 空字符串回退为久坐 | Corner |

### 2.4 目标热量调整（goal × priority 组合）

| Case | 说明 | 类型 |
|---|---|---|
| bulk aggressive adds +400 | 增肌激进 +400 kcal | 正常 |
| bulk balanced adds +325 | 增肌均衡 +325 kcal | 正常 |
| bulk conservative adds +250 | 增肌保守 +250 kcal | 正常 |
| cut aggressive subtracts -500 | 减脂激进 -500 kcal | 正常 |
| cut balanced subtracts -400 | 减脂均衡 -400 kcal | 正常 |
| cut conservative subtracts -300 | 减脂保守 -300 kcal | 正常 |
| maintain uses TDEE directly | 维持体重 = TDEE | 正常 |

### 2.5 宏量营养素分配

| Case | 说明 | 类型 |
|---|---|---|
| uses 2g/kg protein for bulk | 增肌蛋白质 2g/kg | 正常 |
| uses 2.2g/kg protein for cut | 减脂蛋白质 2.2g/kg（保护肌肉） | 正常 |
| uses 1g/kg fat | 脂肪 1g/kg | 正常 |
| fills remaining calories with carbs | 碳水填充剩余热量（允许 ≤4 kcal 舍入误差） | 正常 |
| uses IBW-based protein and fat when BMI > 25 | 超重用户用理想体重（IBW）计算 | 正常 |
| enforces minimum 100g carbs | 碳水最低 100g（防止意外生酮） | 边界 |

### 2.6 最低热量保护

| Case | 说明 | 类型 |
|---|---|---|
| enforces 1500 kcal minimum for males | 男性不低于 1500 kcal | 边界 |
| enforces 1200 kcal minimum for females | 女性不低于 1200 kcal | 边界 |

### 2.7 calculateNutrition（字符串输入包装器）

| Case | 说明 | 类型 |
|---|---|---|
| converts imperial inputs and produces correct results | 英制输入（ft/lb）正确转换并计算 | 正常 |
| converts metric inputs correctly | 公制输入结果与 calculateNutritionFromMetric 一致 | 正常 |

### 2.8 Corner Cases（边界/异常情况）

#### BMI 边界（IBW 切换阈值）

| Case | 说明 | 关注点 |
|---|---|---|
| BMI exactly 25 uses actual weight, not IBW | BMI 恰好 = 25.0 时用实际体重 | 代码是 `bmi > 25`，等于 25 不触发 IBW |
| BMI just above 25 switches to IBW | BMI ≈ 25.3 时切换到 IBW | 刚过阈值即切换 |

#### 零值输入

| Case | 说明 | 关注点 |
|---|---|---|
| height = 0 results in Infinity BMI | 身高 0 → BMI = weight/0² = Infinity | 不抛异常，IBW = 0，蛋白质和脂肪 = 0 |
| weight = 0 produces 0 BMI and hits calorie floor | 体重 0 → BMI = 0，热量触底 | 最低热量保护兜底 |
| age = 0 produces valid results | 年龄 0 → BMR 正常计算（无年龄衰减项） | BMR = 10w + 6.25h + 5 |

#### 空字符串 / 非法枚举值

| Case | 说明 | 关注点 |
|---|---|---|
| empty string gender → male (+5) | gender = "" 走非 female 分支 | 代码仅判断 `=== "female"` |
| unrecognized gender → male (+5) | gender = "other" 同上 | 非 female 一律 +5 |
| empty string goal → maintain | goal = "" 走 else 分支 | 非 bulk/cut 即 maintain |
| empty goalPriority + bulk → balanced (+325) | goalPriority = "" 走 else 分支 | 非 aggressive/conservative 即 balanced |
| empty goalPriority + cut → balanced (-400) | goalPriority = "" 走 else 分支 | 同上 |

#### 多重保护交互

| Case | 说明 | 关注点 |
|---|---|---|
| protein + fat > total → carb floor + recalculation | 极小体型 + 激进减脂 → 蛋白质+脂肪热量 > 总热量 → 碳水 clamp 到 0 → floor 到 100g → dailyCalories 重算 | 碳水 floor 触发后 calories = 宏量之和 |
| calorie floor + carb floor interact correctly | 热量下限和碳水下限同时生效 | calories ≥ 性别下限 且 carbs ≥ 100g 且 calories = 宏量之和 |
