# 报名服务上线指南（多届复用）

本文按“现有静态网站 + 独立 HTTPS API”部署。不要把报名数据库放到 Jekyll/GitHub Pages 目录，也不要把任何 secret 写入前端或 Git。

## 1. 推荐架构

```text
访客浏览器
  ├─ 静态 HTML/CSS/JS：现有 Lab Server / GitHub Pages
  └─ /api/aidp2026/*：API 子域名
                         ↓
               Cloudflare（推荐）或 EdgeOne
                         ↓
                    Nginx + HTTPS
                         ↓
              127.0.0.1:8787 Node 服务
                         ↓
             /home/amax/registration-data/aidp2026
```

- 静态页继续使用仓库现有发布流程。`main` 分支的 GitHub Action 会在 Lab Server 上执行 `git pull` 和 `bundle exec jekyll build`。
- API 需要一个独立子域名，例如 `aidp2026-api.example.org`。请替换成你实际控制 DNS 的域名。
- 现有 Lab Server 若能安装 Node 24、Nginx 并配置 API 子域名，可以复用；否则可使用一台香港/新加坡的小型云服务器。会议规模下 1 vCPU、1–2 GB 内存通常足够作为起步配置。
- `github.io` 不属于你，不能把 GitHub 的 zone 接入自己的 Cloudflare。只需把**自己拥有的 API 子域名**接入 Cloudflare；Turnstile 仍可保护 `hkustsmartlab.github.io` 上的表单。

## 2. 地区验证码规则

生产环境 `CAPTCHA_PROVIDER=auto` 时：

| 访客地区（边缘 IP 地理信息） | 默认验证码 |
|---|---|
| `CN` 中国大陆 | Aliyun Captcha |
| `HK`、`MO`、`TW` 及其他已知国家/地区 | Cloudflare Turnstile |
| `XX`、`T1`、未知或边缘不支持 | 回退选择，用户可手动切换 |

Cloudflare 使用 `CF-IPCountry`，EdgeOne 使用 `EO-Client-IPCountry`。Node 只接受 `TRUST_PROXY_IPS` 指定的直接代理节点所传递的地区头。地区信息只用于本次 `/config` 响应，不写入数据库。IP 地理位置是估计值，因此保留下拉框手动切换。

## 3. 一次性目录与 unit 迁移

仓库已将旧目录 `services/aidp2026-registration/` 一次性迁移为 `services/registration/`，旧 unit `aidp2026-registration.service` 也已替换为 `registration.service`。当前 2026 SQLite、uploads、备份和环境文件都位于新目录；不要再次执行 `mv`。

其他现有部署升级时必须先停止旧 unit，再移动被 Git 忽略的 `.env*`、`data/` 和 `uploads/`，修改 `DATA_DIR`，安装新 unit，核对 SQLite 记录数、PDF 数和 `event_metadata` 后再删除旧 unit。每届使用独立的无登录 Unix 用户和外部 0600 环境文件。新 unit 默认保持 disabled；确认配置和备份后才允许启动。

## 4. 准备项目内运行目录

这个服务规模很小，不需要把代码、配置和数据拆到 `/opt`、`/etc`、`/var/lib`。全部保留在当前项目中：

- 代码：`services/registration/`
- 正式配置：`services/registration/.env.production`
- SQLite 和 PDF：`services/registration/data/`
- 日志：systemd journal

先验证测试：

```bash
cd /home/amax/Public/HKUSTSMARTLab.github.io/services/registration
node --version
npm test
```

创建项目内数据目录，并从当前本机配置复制一份正式配置模板：

```bash
cd /home/amax/Public/HKUSTSMARTLab.github.io/services/registration
mkdir -p data
chmod 0700 data
cp .env .env.production
chmod 0600 .env.production
```

`.env` 继续用于开发；`.env.production` 用于正式运行。二者均已由 `.gitignore` 排除。

## 5. 配置生产环境变量

生成独立管理员令牌：

```bash
openssl rand -hex 32
```

编辑项目内的 `.env.production`，仅当前运行用户可读。下面是一个完整模板；替换域名和密钥，不能保留空值上线：

```dotenv
NODE_ENV=production
HOST=127.0.0.1
PORT=8787
SERVE_STATIC=false
DATA_DIR=/home/amax/registration-data/aidp2026

EVENT_SLUG=aidp2026
EVENT_NAME=AIDP 2026
EVENT_REFERENCE_PREFIX=AIDP26
STATIC_SITE_PATH=conference/aidp2026
CONFERENCE_DATES=2026-11-27,2026-11-28,2026-11-29

# 管理员手动开关；日期仅用于展示，不会自动关闭提交。修改开关后重启服务。
REGISTRATION_OPEN=false
POSTER_OPEN=false
POSTER_DEADLINE=2026-11-18T23:59:59+08:00
RETENTION_DAYS=180
PDF_MAX_BYTES=5242880
UPLOAD_TOKEN_TTL_MS=900000
REQUEST_TIMEOUT_MS=120000

# 填写真实静态站 origin；多个 origin 用英文逗号分隔。
ALLOWED_ORIGINS=https://hkustsmartlab.github.io

# Nginx 与 Node 位于同一台服务器。
TRUST_PROXY=1
TRUST_PROXY_IPS=127.0.0.1,::1
GEO_PROVIDER=cloudflare

CAPTCHA_PROVIDER=auto
TURNSTILE_ENABLED=true
TURNSTILE_SITE_KEY=替换为正式site-key
TURNSTILE_SECRET_KEY=替换为正式secret-key
# 这里填写展示表单的网站 hostname，不是 API 子域名。
TURNSTILE_EXPECTED_HOSTNAMES=hkustsmartlab.github.io

ALIYUN_CAPTCHA_ENABLED=true
ALIYUN_CAPTCHA_REGION=cn
# 验证码2.0控制台“概览”页的身份标，不是16位账号ID。
ALIYUN_CAPTCHA_PREFIX=替换为身份标prefix
# 验证码2.0控制台“场景管理”中 Web/H5 场景的场景ID。
ALIYUN_CAPTCHA_SCENE_ID=替换为SceneId

# 服务端验签使用最小权限 RAM 子账号，不要使用主账号 AccessKey。
ALIYUN_ACCESS_KEY_ID=替换为RAMAccessKeyId
ALIYUN_ACCESS_KEY_SECRET=替换为RAMAccessKeySecret

ADMIN_API_TOKEN=
DEBUG_ADMIN_ENABLED=true
DEBUG_ALLOW_CAPTCHA_BYPASS=false
```

注意：

- 生产环境会拒绝公开的 Turnstile 测试密钥和示例管理员令牌。
- 如果静态站还使用自定义域名，把它加入 `ALLOWED_ORIGINS` 和 `TURNSTILE_EXPECTED_HOSTNAMES`，同时加入 Turnstile 控制台 Hostname Management。
- `1312782179161021` 这类 16 位纯数字是阿里云账号 ID/UID，不是 `prefix`，也不是 `SceneId`。客户端接入使用概览页的 `prefix` 和场景管理页的 `SceneId`；服务端验签另外使用 RAM 子账号 AccessKey。
- 临时密钥若在聊天、日志或截图中出现过，上线前应轮换。
- `DEBUG_ADMIN_ENABLED=true` 只开启管理员诊断接口，仍需 Bearer token；生产环境不能绕过验证码。

保护配置文件：

```bash
chmod 0600 .env.production
chmod 0700 data
```

设置 `NODE_ENV=production` 后，服务会自动读取 `.env.production`；开发模式仍读取 `.env`。

## 6. 启动 Node 常驻服务

项目内单元文件直接以当前仓库路径运行，不复制代码。先确认单元中的 `User=` 与项目目录所有者一致；当前这台机器可使用：

```bash
stat -c '%U' /home/amax/Public/HKUSTSMARTLab.github.io/services/registration
```

安装并启动 systemd 单元：

```bash
sudo cp deploy/registration.service.example /etc/systemd/system/registration.service
# 启动前必须把 unit 中的 ReadWritePaths 占位符替换为本届 DATA_DIR；否则 ProtectSystem=strict 会阻止 SQLite 和 uploads 写入。
sudo systemctl daemon-reload
sudo systemctl enable --now registration
systemctl status registration
```

检查本地 API：

```bash
curl http://127.0.0.1:8787/api/aidp2026/health
curl http://127.0.0.1:8787/api/aidp2026/config
```

日志：

```bash
journalctl -u registration -n 100 --no-pager
```

systemd 直接运行当前仓库内的 `server.js` 和 `src/`。以后修改 `services/registration` 后，GitHub Action 拉取代码，再执行：

```bash
sudo systemctl restart registration
```

纯静态 HTML/CSS/JS 更新仍走现有 Jekyll 发布流程。

## 7. 配置 Nginx 和 HTTPS

仓库提供：

- `deploy/nginx.conf.example`
- `deploy/nginx-cloudflare-real-ip.conf.example`

操作要点：

1. 将 API 子域名写入 `server_name`，先配置有效 TLS 证书。
2. 安装 Real IP 配置：

   ```bash
   sudo cp deploy/nginx-cloudflare-real-ip.conf.example /etc/nginx/aidp2026-cloudflare-real-ip.conf
   ```

3. 将 Nginx 配置中的证书路径、域名改成实际值，启用后执行：

   ```bash
   sudo nginx -t
   sudo systemctl reload nginx
   ```

示例配置让 Nginx 只信任 Cloudflare 公布的网段，使用 `CF-Connecting-IP` 还原访客 IP，再把清洗后的单一 IP 传给 Node。Cloudflare 网段应定期从 <https://www.cloudflare.com/ips/> 更新。

## 8. 配置 Cloudflare

在**拥有 API 子域名的 zone**中：

1. 添加 API 子域名的 A/AAAA 记录。排错期间可先使用 DNS only，源站 HTTPS 验证成功后改为 **Proxied**。
2. SSL/TLS 模式使用 **Full (strict)**，源站证书必须有效且匹配 API 子域名。
3. 打开 **Network → IP Geolocation**，使源站收到 `CF-IPCountry`。生产环境变量对应 `GEO_PROVIDER=cloudflare`。
4. 保持自动 DDoS 防护和 WAF 开启。为两个 POST 路径配置边缘限流，先小流量观察，再按真实报名情况调整。
5. 所有 `/api/aidp2026/*` 绕过缓存；不要把管理员工单、配置或提交响应缓存到边缘。
6. 确认全链路正常后，将源站安全组/防火墙限制为 Cloudflare IP 与必要管理地址，避免绕过边缘直接攻击源站。
7. 观察 Security Events、源站 429/5xx、验证码失败量和重复报名标记。

Cloudflare 的 Turnstile site key/secret key 不是 zone API token，不能用它们自动修改 DNS、WAF 或 DDoS 设置。

## 9. 配置并发布前端

编辑 `conference/aidp2026/assets/registration-config.js`：

```js
window.AIDP_REGISTRATION_CONFIG = {
  apiBase: "https://aidp2026-api.example.org",
};
```

注意：

- 只写 API origin，不要加末尾斜杠或 `/api`。
- 此处不能放任何 secret。
- `ALLOWED_ORIGINS` 必须包含当前静态页的真实 origin。
- 提交并推送 `main` 后，现有 Action 会发布静态页；API 需已先按前述步骤运行。

## 10. 上线验收

### 地区选择（源站本地测试）

Node 只信任配置代理；以下在本机执行可验证规则：

```bash
curl -H 'CF-IPCountry: CN' http://127.0.0.1:8787/api/aidp2026/config
# preferredProvider 应为 aliyun

curl -H 'CF-IPCountry: HK' http://127.0.0.1:8787/api/aidp2026/config
# preferredProvider 应为 turnstile
```

通过公网测试时不要依赖手工构造地区头，Cloudflare 会按真实访客 IP 重写它。可分别请大陆和其他地区的测试人员打开页面核对默认选项。

### 真实浏览器验收

1. 检查首页两个按钮分别定位到会议注册与 Poster 表单。
2. 大陆网络默认腾讯验证码，完成一次真实票据和 PDF 上传。
3. 非大陆网络默认 Cloudflare，完成一次真实票据和 PDF 上传。
4. 手动切换另一家验证码，确认仍可使用；分别测试超过 5 MB 和非 PDF 文件均被拒绝。
5. 验证重复点击/网络重试不会产生意外重复记录，并确认两步上传全部完成后才显示成功。
6. 使用管理员接口检查记录、重复标记、CSV 导出和鉴权 PDF 下载。
7. 模拟错误票据、过期票据和 API 不可用，确认均不会伪造成功状态。
8. 确认数据库不在 Web 根目录，备份和恢复流程可用。

腾讯滑块在无头浏览器中可能触发 403 风控，因此不能把自动化加载成功当作真实票据验收；必须用正式域名和真实浏览器完成一次。

## 11. 收集和清理报名数据

以下命令在服务器本机执行，令牌从受保护的 `.env` 读取，不要把它写进命令历史或脚本输出。

```bash
cd /home/amax/Public/HKUSTSMARTLab.github.io/services/registration
export ADMIN_API_TOKEN="$(sed -n 's/^ADMIN_API_TOKEN=//p' .env)"
```

核查全部记录：

```bash
curl -sS -H "Authorization: Bearer $ADMIN_API_TOKEN" \
  'http://127.0.0.1:8787/api/aidp2026/admin/submissions?limit=200'
```

只核查会议注册或 Poster：

```bash
curl -sS -H "Authorization: Bearer $ADMIN_API_TOKEN" \
  'http://127.0.0.1:8787/api/aidp2026/admin/submissions?kind=conference'

curl -sS -H "Authorization: Bearer $ADMIN_API_TOKEN" \
  'http://127.0.0.1:8787/api/aidp2026/admin/submissions?kind=poster'
```

导出 CSV：

```bash
curl -sS -H "Authorization: Bearer $ADMIN_API_TOKEN" \
  -o aidp2026-conference.csv \
  'http://127.0.0.1:8787/api/aidp2026/admin/export.csv?kind=conference'

curl -sS -H "Authorization: Bearer $ADMIN_API_TOKEN" \
  -o aidp2026-posters.csv \
  'http://127.0.0.1:8787/api/aidp2026/admin/export.csv?kind=poster'
```

下载某个 Poster PDF，把编号替换成真实 `AIDP26-P-...`：

```bash
curl -sS -H "Authorization: Bearer $ADMIN_API_TOKEN" \
  -o poster.pdf \
  'http://127.0.0.1:8787/api/aidp2026/admin/submissions/AIDP26-P-000000000000/pdf'
```

删除某条记录。会议记录会删除报名数据；Poster 记录会同时删除元数据和 PDF 文件：

```bash
curl -sS -X DELETE \
  -H "Authorization: Bearer $ADMIN_API_TOKEN" \
  'http://127.0.0.1:8787/api/aidp2026/admin/submissions/AIDP26-P-000000000000'
```

原始数据库和 PDF 分别位于：

```text
services/registration/data/registrations.sqlite
services/registration/data/uploads/
```

正式使用时不要直接手工编辑 SQLite。先通过管理员 API 导出或删除；需要备份时使用 SQLite 感知的一致备份方式。

## 12. 腾讯 EdgeOne 替代方案

若主要用户在中国大陆，也可把自有静态域名和 API 域名接入 EdgeOne：

1. 用 CNAME 接入 API 子域名，配置 HTTPS 回源、WAF、限流和 DDoS 防护。
2. 在站点全局配置或规则引擎中开启 **客户端 IP 地理位置头部**，名称设为 `EO-Client-IPCountry`。
3. 环境变量改为：

   ```dotenv
   GEO_PROVIDER=edgeone
   GEO_COUNTRY_HEADER=EO-Client-IPCountry
   ```

4. 不要继续加载 Cloudflare 专用 Real IP 配置；按 EdgeOne 官方回源头和可信网段配置真实客户端 IP。
5. EdgeOne 文档目前说明国家解析暂不支持 IPv6；未获得地区时使用回退并允许手动切换。
6. 中国大陆加速可能涉及 ICP 备案，需在上线前确认。

## 13. 运维要求

- 备份 `/home/amax/registration-data/aidp2026/registrations.sqlite`、WAL 和 `/home/amax/registration-data/aidp2026/uploads/` 中的 PDF，并定期做恢复演练；优先使用 SQLite 感知的备份方式。
- 主机磁盘和备份都应加密。默认 180 天只清理在线数据库，管理员导出和历史备份需按同一隐私政策另行清理。
- 管理员导出包含个人数据，下载后限制访问并按期删除。
- 更新 API 代码后运行 `npm test` 和 `systemctl restart`；更新静态页后检查浏览器缓存中的 `registration-config.js` 是否为最新版本。
- 发生攻击时在边缘加严规则，不要通过关闭服务端验证码来“恢复服务”。
