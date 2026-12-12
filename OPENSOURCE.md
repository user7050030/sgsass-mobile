# 开源副本说明

这是从工作项目整理出的**可公开源码快照**，版本 **v3.0.0 Beta（versionCode 27）**。
已按 `THIRD_PARTY.md` 与 `.gitignore` 的边界清理，**不含任何签名私钥、无许可第三方脚本、
截图日志与个人数据**，可安全提交到公开仓库。

## 这份副本包含什么

- **完整源码**：4 个 Java 文件、首页/协议页/面板脚本、屏蔽器、GM 兼容层
- **构建工具链脚本**：`build.sh` / `build.ps1` / `strip_src.py` / `check_js.py` / `inject_dex.py` / `axml.py`
- **许可证**：`LICENSE`（Apache-2.0）、`NOTICE`、`THIRD_PARTY.md`、`licenses/`
- **资源**：字体（OFL 1.1）、海报、图标
- **调试用签名**：`debug.keystore`（口令 `android`，本就是公开的调试密钥）

## 明确不包含（重要）

| 内容 | 原因 | 如何获取 |
|---|---|---|
| `keys/*.jks`、`keystore.properties` | 含发布私钥与口令，泄露即可被冒名签名 | 自己生成，见下方 |
| `app/assets/jinnangdai.user.js`（约 9.9 MB） | 锦囊袋运行时，出处与内嵌数据表权利待确认（灰色地带） | 从锦囊妙计官方渠道自行下载 |
| `app/res/raw/daxiaochao.js` / `_lk/` | 打小抄无许可证，默认保留所有权利 | 作者授权后自备 |
| `build/`、`*.apk`、`_*.png/log/txt` | 构建产物、调试截图与个人数据 | 无需，构建时自动生成 |
| `lspatch/`、`modsrc/`、`testapp/` | 实验性/体积过大的本地环境（55 MB+） | 非必需，按需向作者索取 |
| 游戏本体、账号、登录凭据 | 不属于本项目 | 运行时访问 `web.sanguosha.com` |

构建时若缺少第三方脚本，`build.sh` 会告警并降级（相关功能不可用），不会中断。

## 构建

不是 Gradle 工程，直接调 `aapt2 → javac → d8 → zipalign → apksigner`。

### 依赖

| 工具 | 版本 |
|---|---|
| JDK | 17 |
| Android SDK Build-Tools | 34.0.0 |
| Android Platform | android-34 |
| Python | 3.8+ |
| Node.js | 18+（仅 `node --check`） |

工具链默认从仓库同级 `../.buildtools` 取，可用环境变量覆盖：

```bash
# 方式一：把 .buildtools 放到与仓库同级的目录
bash build.sh beta

# 方式二：环境变量指定
SDK=/opt/android-sdk JDK=/usr/lib/jvm/jdk-17 BUILDTOOLS=/opt/buildtools bash build.sh beta
```


## 许可证

本项目自有代码为 Apache-2.0；第三方组件按 `THIRD_PARTY.md` 各自的许可分发。
「三国杀」及相关商标归游卡桌游所有，本项目与其无任何关联。
