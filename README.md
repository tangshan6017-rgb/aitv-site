# AiTv 独立站

静态单页 + Vercel serverless 代理，部署到 Vercel 即可（Framework: Other，无构建命令）。

- `index.html` — 全部前端（黑黄懂片帝风、AI搜剧快速/智能、白卡结果、详情浮层、HLS 播放+自动换源、收藏/历史/片单、本地登录、午夜片单登录后可见、站长后台本地统计）
- `api/proxy.js` — CMS/海报代理（白名单 5 源 + 海报域名），前端优先走它，失败自动回退 `https://aitv-proxy.vercel.app/api`
- 电视版：网址带 `?tv=1` 隐藏午夜片单和站长后台
- 账号/历史/收藏存在浏览器 localStorage（纯本地，无服务器数据库）
- 智能搜索为关键词提取（公开版无模型调用），快速搜索直达 5 源
