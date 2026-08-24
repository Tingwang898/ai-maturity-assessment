# AI Maturity Assessment MVP

一个无需安装依赖的静态 Web MVP。使用浏览器的 localStorage 保存问卷草稿和提交状态。

## 发布

项目已按 Netlify 静态站点发布准备完成。首次发布与后续 Supabase 接入注意事项见 [DEPLOYMENT.md](DEPLOYMENT.md)。

## 启动

在本目录运行：

```bash
python3 -m http.server 4173
```

然后在浏览器打开 `http://localhost:4173`。

## 使用

1. 在“问卷中心”选择一个模拟角色。
2. 完成评分后保存草稿或提交问卷。
3. 在“结果仪表盘”查看已提交问卷的加权结果。
4. 如需快速查看仪表盘，可点击“加载演示数据”。

原始方法论题库来自 `AI maturity assessment framework_v2.0.xlsx`，共 87 道题目。
