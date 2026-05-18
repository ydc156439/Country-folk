# 星铸牌阵 PVP

一个浏览器运行的多端 PVP 卡牌对战游戏。玩家通过房间码进入同一局，双方选择角色后自动开始回合制对战。

## 本地运行

```bash
npm start
```

然后打开：

```text
http://localhost:4173
```

同一局域网的其他设备可以访问主机 IP，例如：

```text
http://你的电脑IP:4173
```

## 部署说明

这个游戏需要 Node.js 服务器处理房间和同步，所以不能只用 GitHub Pages 部署。GitHub 可以用来托管代码，公网运行建议部署到 Render、Railway、Fly.io 或 VPS。

部署平台设置：

- Build command: 留空或 `npm install`
- Start command: `npm start`
- Port: 使用平台提供的 `PORT` 环境变量，`server.js` 已支持

## 文件结构

```text
index.html          前端界面
server.js           PVP 房间与战斗服务器
assets/avatars/     角色头像
```
