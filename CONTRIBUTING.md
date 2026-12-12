# 参与开发

这个项目的代码量不大，但**环境依赖比较刁钻**（非 Gradle 构建、注入脚本跑在
游戏页里、登录链路涉及多家渠道），所以下面几条最好先看一遍。

## 环境

```bash
# 需要：JDK 17、Android SDK build-tools 34 + platform android-34、Python 3.8+、Node 18+
git clone <your-fork> && cd mobile

# 工具链不在默认位置时用环境变量指过去
SDK=/opt/android-sdk JDK=/usr/lib/jvm/jdk-17 bash build.sh

# 产物
ls 三国杀手机助手-v2.9.5-Beta.apk
```

第三方脚本（锦囊袋运行时、综合插件、小抄）不在仓库里，缺失时构建会告警但不失败，
详见 [THIRD_PARTY.md](THIRD_PARTY.md)。想联调锦囊袋相关功能，需要自己按表里的路径放好文件。



## 报问题

请带上：

- 机型 / Android 版本 / App 版本（版本页可见）
- 哪个渠道、哪种登录方式（扫码 / 网页账密）
- 复现步骤，以及关键日志：
  ```bash
  adb logcat -s JinnangMobile JinnangMobile-Console
  ```
  日志里如果有 `openid=`、`access_token=`、`ticket=` 之类的字段，**先打码再贴**。

## 不接受的方向

本项目定位是「浏览器壳 + 脚本生态」，以下改动不在范围内：读取或修改对局内存/协议、
伪造对局结果、绕过付费与实名、批量挂机。这类 PR 会直接关闭。
