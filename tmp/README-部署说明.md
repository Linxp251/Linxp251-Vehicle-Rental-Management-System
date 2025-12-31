# 车辆租续管理系统 - 部署说明

## 项目概述

这是一个基于 Next.js 16 开发的车辆租赁管理系统，支持：
- 车辆管理（增删改查、状态管理）
- 客户管理
- 司机管理
- 租赁管理（创建租赁、部分还车、全部还车）
- 统计报表

## 技术栈

- **前端框架**: Next.js 16 (App Router)
- **UI库**: React 19
- **语言**: TypeScript 5
- **样式**: Tailwind CSS 4
- **数据库**: PostgreSQL
- **ORM**: Drizzle ORM
- **包管理器**: pnpm

## 开发环境要求

### 1. 必需软件

```bash
# Node.js 版本
Node.js 18.x 或更高版本（推荐 20.x 或 21.x）

# pnpm（包管理器）
npm install -g pnpm

# PostgreSQL 数据库
PostgreSQL 14 或更高版本
```

### 2. 环境变量配置

项目需要配置以下环境变量（在本地开发时）：

```env
# 数据库连接信息
DATABASE_URL="postgresql://用户名:密码@localhost:5432/数据库名"

# 可选：API密钥等配置
# API_KEY=your_api_key_here
```

### 3. 数据库初始化

系统会自动创建以下表结构：
- `vehicles` - 车辆表
- `customers` - 客户表
- `drivers` - 司机表
- `rentals` - 租赁记录表
- `rental_items` - 租赁明细表

## 部署步骤

### 本地开发环境

```bash
# 1. 解压项目包
tar -xzf vehicle-rental-management-system.tar.gz
cd /path/to/extracted/project

# 2. 安装依赖
pnpm install

# 3. 配置数据库连接
# 编辑环境变量文件或直接在代码中配置

# 4. 运行开发服务器
pnpm dev

# 访问 http://localhost:5000
```

### 生产环境部署

```bash
# 1. 安装依赖
pnpm install

# 2. 构建项目
pnpm build

# 3. 启动生产服务器
pnpm start

# 或使用 PM2 管理进程
pm2 start npm --name "vehicle-rental" -- start
```

## 目录结构说明

```
src/
├── app/                    # Next.js App Router 页面
│   ├── api/               # API 路由
│   │   ├── vehicles/      # 车辆管理API
│   │   ├── customers/     # 客户管理API
│   │   ├── drivers/       # 司机管理API
│   │   ├── rentals/       # 租赁管理API（含部分还车）
│   │   └── stats/         # 统计报表API
│   ├── vehicles/          # 车辆管理页面
│   ├── customers/         # 客户管理页面
│   ├── drivers/           # 司机管理页面
│   ├── rentals/           # 租赁管理页面
│   ├── stats/             # 统计报表页面
│   └── page.tsx           # 首页
├── storage/
│   └── database/
│       ├── shared/
│       │   └── schema.ts  # 数据库schema定义
│       ├── vehicleManager.ts
│       ├── customerManager.ts
│       ├── driverManager.ts
│       └── rentalManager.ts
└── ...
```

## 主要功能说明

### 1. 部分还车功能（最新实现）

当一个客户同时租赁多辆车时，可以选择部分或全部归还：

- **前端**: `src/app/rentals/page.tsx`
  - 点击"还车"按钮打开选择对话框
  - 勾选要归还的车辆
  - 实时显示每辆车的租金和总租金

- **后端**: `src/app/api/rentals/[id]/complete-items/route.ts`
  - 接收选中的车辆ID列表
  - 计算选中车辆的租金
  - 更新车辆和司机状态为available
  - 累加到总租金或完成整个租赁

### 2. 数据库字段说明

#### rental_items 表新增字段：
- `status`: VARCHAR(20) - 车辆归还状态（active/completed）
- `updated_at`: TIMESTAMP - 最后更新时间

## 常见问题

### Q1: 启动时提示数据库连接失败？
**A**: 检查 `DATABASE_URL` 环境变量是否正确配置，确保 PostgreSQL 服务正在运行。

### Q2: 端口冲突怎么办？
**A**: 修改 `next.config.ts` 中的端口配置，或使用环境变量 `PORT=3001 pnpm dev`

### Q3: 如何重置数据库？
**A**: 删除并重新创建数据库，系统会自动初始化表结构。

## 技术支持

如遇问题，请检查：
1. Node.js 和 pnpm 版本是否符合要求
2. PostgreSQL 数据库是否正常运行
3. 端口是否被占用
4. 网络连接是否正常

## 许可证

本项目仅供学习和内部使用。
