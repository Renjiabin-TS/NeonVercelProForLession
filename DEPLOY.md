# 部署指南

## Zeabur 部署（推荐）

Zeabur 对大陆用户友好，服务器位于台湾，访问速度快。

### 步骤 1: 上传到 GitHub

```bash
# 初始化 Git 仓库（如果还没有）
git init

# 添加所有文件
git add .

# 提交
git commit -m "Initial commit"

# 创建 GitHub 仓库后，添加远程仓库
git remote add origin https://github.com/你的用户名/neon-vercel-pro-for-lession.git

# 推送代码
git push -u origin main
```

### 步骤 2: 在 Zeabur 上部署

1. 访问 https://zeabur.com 并登录（推荐使用 GitHub 登录）

2. 点击 "New Project" 创建新项目

3. 选择 "Deploy from GitHub"

4. 选择你的 GitHub 仓库

5. Zeabur 会自动检测项目类型并部署

### 步骤 3: 配置环境变量

在 Zeabur 项目设置中，添加环境变量：

```
DATABASE_URL=postgresql://neondb_owner:npg_1ETdrZiGwfC7@ep-aged-mode-aoqfuv13-pooler.c-2.ap-southeast-1.aws.neon.tech/neondb?sslmode=require
```

### 步骤 4: 等待部署完成

Zeabur 会自动：
- 检测 Node.js 项目
- 安装依赖
- 启动服务器
- 分配域名

部署完成后，你将获得一个 `.zeabur.app` 结尾的访问地址。

---

## Railway 部署（备选）

如果选择 Railway：

### 步骤 1: 安装 Railway CLI

```bash
npm install -g @railway/cli
```

### 步骤 2: 登录

```bash
railway login
```

### 步骤 3: 初始化并部署

```bash
railway init
railway up
```

### 步骤 4: 设置环境变量

在 Railway 控制台中设置 `DATABASE_URL` 环境变量。

---

## 验证部署

部署成功后，访问你的应用 URL，确保：
- ✅ 首页正常显示
- ✅ 可以添加课时
- ✅ 可以查看日历
- ✅ 数据库连接正常
