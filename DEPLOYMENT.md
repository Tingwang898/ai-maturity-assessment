# Netlify 发布说明

## 当前发布形态

- 静态网站，无构建步骤；Netlify 发布目录为项目根目录。
- 问卷草稿和提交状态暂时保存在访问者浏览器的 `localStorage`，不会在同事之间同步。
- `netlify.toml` 已配置基础安全响应头；接入 Supabase 后，需要将其项目地址加入 `connect-src`。

## 首次发布

1. 将本目录初始化为私有 GitHub 仓库并推送至 `main` 分支。
2. 在 Netlify 选择 **Add new project → Import an existing project → GitHub**。
3. 选择该仓库，保持以下设置：
   - Base directory：留空；
   - Build command：留空；
   - Publish directory：`.`。
4. 点击 Deploy，记录生成的 `*.netlify.app` 地址并分享给测试同事。

## 后续更新

推送至 `main` 后，Netlify 自动创建生产版本。建议在功能调整时使用分支或 Pull Request，让 Netlify 生成 Deploy Preview 后再合并。

## Supabase 接入前的注意事项

- 不要把 Supabase service role / secret key 写入 GitHub 或前端文件。
- 后续在 Netlify 后台配置项目环境变量，并为 Supabase 数据表启用 RLS。
- 若加入 Supabase API，在 `netlify.toml` 的 CSP 中把对应 Supabase 项目域名添加至 `connect-src`。
