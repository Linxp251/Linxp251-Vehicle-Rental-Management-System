# 车辆租续管理系统

完整的车辆租赁管理系统，支持多车租赁和部分还车功能。

## 项目特点

- ✅ 完整的CRUD功能（车辆、客户、司机、租赁）
- ✅ 支持一个客户同时租赁多辆车
- ✅ **部分还车功能**：可以选择归还哪一辆或哪几辆车
- ✅ 自动计算租金（日租/包月）
- ✅ 数据一致性保障（事务处理）
- ✅ 统计报表功能

## 技术栈

- **前端**: Next.js 16 + React 19 + TypeScript 5
- **样式**: Tailwind CSS 4
- **数据库**: PostgreSQL
- **ORM**: Drizzle ORM
- **包管理**: pnpm

## 快速开始

### 1. 环境要求

- Node.js 18+ (推荐 20.x 或 21.x)
- PostgreSQL 14+
- pnpm

### 2. 安装依赖

```bash
pnpm install
```

### 3. 数据库配置

确保 PostgreSQL 已启动并创建数据库。系统会自动创建表结构。

### 4. 启动开发服务器

```bash
pnpm dev
```

访问 http://localhost:5000

## 项目结构

```
vehicle-rental-management/
├── package.json
├── tsconfig.json
├── next.config.ts
├── postcss.config.mjs
├── .gitignore
├── src/
│   ├── app/
│   │   ├── api/                    # API 路由
│   │   │   ├── vehicles/          # 车辆管理API
│   │   │   ├── customers/         # 客户管理API
│   │   │   ├── drivers/           # 司机管理API
│   │   │   ├── rentals/           # 租赁管理API ⭐
│   │   │   │   ├── [id]/complete-items/  # 部分还车API ⭐
│   │   │   └── stats/             # 统计API
│   │   ├── vehicles/              # 车辆管理页面
│   │   ├── customers/             # 客户管理页面
│   │   ├── drivers/               # 司机管理页面
│   │   ├── rentals/               # 租赁管理页面（含部分还车UI）⭐
│   │   ├── stats/                 # 统计报表页面
│   │   ├── layout.tsx
│   │   ├── page.tsx
│   │   └── globals.css
│   └── storage/
│       └── database/
│           ├── shared/
│           │   └── schema.ts       # 数据库Schema
│           ├── vehicleManager.ts
│           ├── customerManager.ts
│           ├── driverManager.ts
│           └── rentalManager.ts    # 租赁管理（含部分还车逻辑）⭐
```

## 核心功能说明

### 部分还车功能 ⭐

当一个客户同时租赁多辆车时，可以选择部分或全部归还：

**前端** (`src/app/rentals/page.tsx`):
- 点击"还车"按钮打开选择对话框
- 勾选要归还的车辆
- 实时显示每辆车的租金和总租金
- 支持日租和包月两种计费模式

**后端** (`src/app/api/rentals/[id]/complete-items/route.ts`):
- 接收选中的车辆ID列表
- 计算选中车辆的租金
- 更新车辆和司机状态为available
- 累加到总租金或完成整个租赁

**数据库** (`src/storage/database/rentalManager.ts`):
- `completeRentalItems()` 方法实现部分还车逻辑
- 使用事务确保数据一致性
- 当所有车辆归还时，自动更新租赁状态为completed

### 数据库Schema

#### rentalItems 表新增字段：
- `status`: VARCHAR(20) - 车辆归还状态（active/completed）
- `updatedAt`: TIMESTAMP - 最后更新时间

## API 接口

### 车辆管理
- `GET /api/vehicles` - 获取车辆列表
- `POST /api/vehicles` - 创建车辆
- `GET /api/vehicles/:id` - 获取车辆详情
- `PUT /api/vehicles/:id` - 更新车辆
- `DELETE /api/vehicles/:id` - 删除车辆

### 客户管理
- `GET /api/customers` - 获取客户列表
- `POST /api/customers` - 创建客户
- `GET /api/customers/:id` - 获取客户详情
- `PUT /api/customers/:id` - 更新客户
- `DELETE /api/customers/:id` - 删除客户

### 司机管理
- `GET /api/drivers` - 获取司机列表
- `POST /api/drivers` - 创建司机
- `GET /api/drivers/:id` - 获取司机详情
- `PUT /api/drivers/:id` - 更新司机
- `DELETE /api/drivers/:id` - 删除司机

### 租赁管理
- `GET /api/rentals` - 获取租赁列表
- `POST /api/rentals` - 创建租赁
- `GET /api/rentals/:id` - 获取租赁详情
- `POST /api/rentals/:id/complete` - 完成租赁（全部还车）
- `POST /api/rentals/:id/complete-items` - 部分还车 ⭐
- `DELETE /api/rentals/:id` - 删除租赁

### 统计报表
- `GET /api/stats/vehicles` - 车辆租赁统计
- `GET /api/stats/rentals` - 租金统计

## 获取完整代码

由于文件较多，建议采用以下方式之一：

### 方案A：从GitHub克隆（推荐）

如果项目已上传到GitHub：
```bash
git clone <repository-url>
cd vehicle-rental-management
pnpm install
pnpm dev
```

### 方案B：手动创建

1. 创建项目目录和子目录
2. 按照上述结构创建所有文件
3. 从项目文件清单中复制代码（见下方）

## 核心文件清单

### 必需文件（按优先级）

1. **配置文件** (6个)
   - package.json
   - tsconfig.json
   - next.config.ts
   - postcss.config.mjs
   - .gitignore

2. **数据库层** (5个)
   - src/storage/database/index.ts
   - src/storage/database/shared/schema.ts ⭐
   - src/storage/database/vehicleManager.ts
   - src/storage/database/customerManager.ts
   - src/storage/database/driverManager.ts
   - src/storage/database/rentalManager.ts ⭐

3. **API接口** (10个)
   - src/app/api/vehicles/route.ts
   - src/app/api/vehicles/[id]/route.ts
   - src/app/api/customers/route.ts
   - src/app/api/customers/[id]/route.ts
   - src/app/api/drivers/route.ts
   - src/app/api/drivers/[id]/route.ts
   - src/app/api/rentals/route.ts ⭐
   - src/app/api/rentals/[id]/route.ts
   - src/app/api/rentals/[id]/complete-items/route.ts ⭐
   - src/app/api/stats/vehicles/route.ts
   - src/app/api/stats/rentals/route.ts

4. **前端页面** (7个)
   - src/app/layout.tsx
   - src/app/page.tsx
   - src/app/globals.css
   - src/app/vehicles/page.tsx
   - src/app/customers/page.tsx
   - src/app/drivers/page.tsx
   - src/app/rentals/page.tsx ⭐
   - src/app/stats/page.tsx

## 注意事项

1. 确保PostgreSQL服务正在运行
2. 首次运行会自动创建表结构
3. 端口5000已被占用时，可修改 package.json 中的 dev 脚本
4. 部分还车功能需要确保 rentalItems 表包含 status 和 updated_at 字段

## 常见问题

### Q: 启动时提示数据库连接失败？
A: 检查数据库配置和PostgreSQL服务状态

### Q: 端口被占用怎么办？
A: 修改 `package.json` 中的 dev 脚本：`next dev -p 3001`

### Q: 如何重置数据库？
A: 删除并重新创建数据库，系统会自动初始化

## 许可证

仅供学习和内部使用

---

**获取完整代码**：请联系我获取完整的文件代码清单，或使用GitHub克隆完整项目。
