# Pocket Journal

- 公开文章与附件位于 `content/`。不要将私有笔记、参考文章、示例或测试数据写入这个目录。测试使用系统临时目录。
- 首页掌机与天空的代码位于 `src/components/handheld/`。Three.js 只在首页加载，阅读页使用静态 HTML。
- 变更后执行 `pnpm check` 和 `pnpm build`。涉及笔记解析和路由时，同时检查空库与含中文文件名的笔记库。
- 作者主动发布。发布前展示待公开的变更和验证结果，经确认后使用 `pnpm blog:publish`。详见 [发布决策](docs/adr/0001-public-blog-repository.md)。
