# 小猪盒子

给 3 岁多小朋友玩的小游戏合集。它是一个可以装到桌面的网页应用，iPhone、iPad、安卓平板和 Mac 用的是同一份代码，装好后断网也能玩。

## 安装到设备

先把仓库设置里的 **Settings → Pages → Source** 选为 **GitHub Actions**（只需一次）。之后每次推送到 `main` 都会自动发布到 `https://<用户名>.github.io/piggy-box/`。

- **iPhone / iPad**：用 Safari 打开网址，点“分享”，选“添加到主屏幕”，然后**联网从桌面图标打开一次**。
- **安卓平板**：用 Chrome 或 Edge 打开，在菜单里选“安装应用”。
- **Mac**：Safari 选“文件 → 添加到程序坞”，或用 Chrome 安装。

长按首页右下角的“家长长按”打开设置：声音、每次玩多久、是否已可离线游玩、更新版本。

想防止孩子退出应用，可以开 iOS 的“引导式访问”或安卓的“固定屏幕”。

## 开发

需要 Node 22.12 以上。

```bash
npm install
npm run dev      # 终端会显示局域网地址，平板连同一个 Wi-Fi 就能打开
npm run check    # 类型检查
npm test         # 单元测试
npm run build
```

局域网地址不是 HTTPS，所以只能试玩，不能测试安装和离线。

## 加一个新游戏

在 `src/games/` 下新建一个目录，放两个文件，首页会自动出现：

- `game.ts`：名字、图标、颜色和排序，字段见 `src/games/types.ts`
- 一个 Svelte 组件，接收 `paused` 和 `onexit`

可以参考 `src/games/bubbles/`。规则写在 `world.ts`（有测试），画面写在 `painter.ts`，组件负责把两者连起来。

现成可用的公共部分：

| 位置 | 用途 |
|---|---|
| `src/art/animals.ts` | 8 只动物的名字和图片 |
| `src/art/foods.ts` | 10 样食物的名字、量词、颜色和图片 |
| `src/lib/audio.ts` | `playSound` 播放音效，`speak` 说中文 |
| `src/lib/synth.ts` | 合成的音效和动物叫声 |
| `src/shell/Party.svelte` | 一局结束的庆祝画面 |

## 设计约定

- 没有失败、倒计时和扣分，点错了也有温和的回应。
- 不需要识字，靠画面和语音就能玩。
- 可点的东西要大，判定要宽松，支持多指。
- 横屏和竖屏都要能玩（iOS 网页应用锁不了方向）。
- 没有广告、外部链接和数据上传，设置只存在本机。
- 这是公开仓库，**不要提交孩子的名字、照片和家人的录音**。
