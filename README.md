# Pocket Journal

用 Obsidian 写作，用 Astro 生成静态博客。首页的 Three.js 掌机可以翻阅文章，也可以拆开进入栏目。文章页独立加载，Pagefind 为已发布文章提供中文全文搜索。

## 本地写作

使用 Node.js 24 和 `package.json` 指定的 pnpm 版本，在项目根目录运行以下命令。

```sh
pnpm install --frozen-lockfile
mkdir -p content
pnpm dev
```

在 Obsidian 中选择「打开本地仓库」，打开 `content/`。保存笔记后，浏览器会自动刷新。开发预览直接匹配笔记文本，执行 `pnpm build` 和 `pnpm preview` 可以检查生成的站点和全文索引。

`content/` 中的所有 Markdown 和附件都会公开。隐藏文件和隐藏目录（包括 `.obsidian` 与 `.trash`）不参与发布。草稿和私人资料请保存在库外。GitHub 上可以看到原文、属性以及网页中隐藏的 `%% 注释 %%`。

| 一级目录 | 栏目 | 掌机入口 |
| --- | --- | --- |
| 技术研究 | 技术研究 | 处理器 |
| 开源项目 | 开源项目 | 主板 |
| 生活记录 | 生活记录 | 电池 |
| 知识库、其他目录或根目录 | 知识库 | 外壳 |

可直接新建 Markdown，不需要填写属性。默认标题取自文件名，摘要取自首段正文。可以用 `title`、`description`、`date`、`slug`、`tags` 和 `aliases` 自定义。子目录和标签可用于筛选。重名时给文章指定不同的 `slug`，在双链中写清路径。

在掌机上选择「拆开看看」里的主板，或打开 `/projects/` 查看开源项目。点击 MobileUse 卡带进入项目详情。在登录界面示例中选择控件，可以看到查找控件和定位源码的命令。

在 Obsidian 的 `tags` 属性中添加 `项目/MobileUse`，文章就会出现在项目详情页的「相关文章」中。文章按日期倒序排列，没有关联文章时隐藏整个列表和导航入口。点击标题上方的项目标签可以返回项目详情页。文章可保留在原目录，也可添加多个项目标签。正文里的标签只用于普通筛选。

支持 Markdown 表格、任务列表、代码高亮、脚注、数学公式、Mermaid，以及 Obsidian 的双链、标题跳转、别名、笔记嵌入、带尺寸的图片、提示框和高亮。笔记间引用使用 `[[文件名#标题|显示文本]]`，附件可以放进 `content/attachments/`，通过 `![[图片.png|480]]` 嵌入。

## 主动发布

首次部署需要创建公开仓库 `MimicHunterZ/mimichunterz.github.io`，将 Pages 的构建来源设为 GitHub Actions。后续在项目根目录执行以下命令。

```sh
pnpm blog:publish
```

1. 命令检查当前分支和远端，按文件名和本地修改日期补写缺少的 `slug` 与 `date`。保留这两个字段，改名或移动笔记时原有网址和日期就能保持稳定。
2. `pnpm check` 检查代码、属性、链接和附件并运行测试。`pnpm build` 生成 `dist/` 及文章搜索索引。空库也可以构建。
3. 核对待公开的本地提交和笔记变更。输入 `y` 后，命令只为 `content/` 的变更创建新提交，并将本地 `main` 推送到 GitHub。取消会保留已补写的属性和暂存状态。涉及网站代码的修改需要先单独提交。
4. GitHub Actions 在 `main` 更新后检查、构建并部署到 [GitHub Pages](https://mimichunterz.github.io/)。
