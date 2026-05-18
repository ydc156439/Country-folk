const http = require("http");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const PORT = Number(process.env.PORT || 4173);
const ROOT = __dirname;

const cardLibrary = {
  strike: { id: "strike", name: "劈砍", cost: 1, type: "attack", tag: "基础", text: "造成 7 点伤害。", damage: 7, icon: "slash" },
  guard: { id: "guard", name: "格挡", cost: 1, type: "defense", tag: "基础", text: "获得 8 点护盾。", block: 8, icon: "shield" },
  breathe: { id: "breathe", name: "调息", cost: 0, type: "power", tag: "基础", text: "抽 1 张牌，获得 1 点能量。", draw: 1, energy: 1, icon: "eye" },
  dq_sigh: { id: "dq_sigh", name: "长叹", cost: 0, type: "defense", tag: "DQ", text: "获得 5 护盾。若本回合没有造成伤害，再抽 1 张牌。", block: 5, drawIfNoDamage: 1, icon: "wind" },
  dq_landfill: { id: "dq_landfill", name: "填海推进", cost: 2, type: "attack", tag: "DQ", text: "造成 10 伤害并获得 6 护盾。", damage: 10, block: 6, icon: "hammer" },
  dq_continent: { id: "dq_continent", name: "大陆压顶", cost: 3, type: "attack", tag: "DQ", text: "造成 18 伤害。若你有护盾，额外造成 5 伤害。", damage: 18, bonusIfBlocked: 5, icon: "wall" },
  xcc_interface: { id: "xcc_interface", name: "脑机接口", cost: 1, type: "power", tag: "xcc", text: "获得 1 能量，抽 1 张牌。", energy: 1, draw: 1, icon: "eye" },
  xcc_pulse: { id: "xcc_pulse", name: "神经脉冲", cost: 2, type: "attack", tag: "xcc", text: "造成 12 伤害。若本回合打过能力牌，额外造成 4 伤害。", damage: 12, bonusIfPower: 4, icon: "bolt" },
  xcc_firewall: { id: "xcc_firewall", name: "接口防火墙", cost: 2, type: "defense", tag: "xcc", text: "获得 12 护盾，抽 1 张牌。", block: 12, draw: 1, icon: "shield" },
  yyj_hook: { id: "yyj_hook", name: "打捞钩", cost: 1, type: "attack", tag: "yyj", text: "造成 6 伤害，削去 5 点敌方护盾。", damage: 6, pierce: 5, icon: "hook" },
  yyj_tide: { id: "yyj_tide", name: "潮汐护甲", cost: 2, type: "defense", tag: "yyj", text: "获得 10 护盾，恢复 3 生命。", block: 10, heal: 3, icon: "wave" },
  yyj_salvage: { id: "yyj_salvage", name: "深海补给", cost: 1, type: "heal", tag: "yyj", text: "恢复 6 生命，抽 1 张牌。", heal: 6, draw: 1, icon: "leaf" },
  tc_sakura: { id: "tc_sakura", name: "樱花斩", cost: 1, type: "attack", tag: "tc", text: "造成 8 伤害。若使用过公共牌，额外造成 4 伤害。", damage: 8, bonusIfPublic: 4, icon: "slash" },
  tc_bargain: { id: "tc_bargain", name: "离岸筹码", cost: 0, type: "power", tag: "tc", text: "抽 1 张牌。本回合下一张公共牌费用 -1。", draw: 1, publicDiscount: 1, icon: "coin" },
  tc_receipt: { id: "tc_receipt", name: "票据护盾", cost: 2, type: "defense", tag: "tc", text: "获得 11 护盾。若手牌中有公共牌，额外获得 4 护盾。", block: 11, bonusBlockIfPublicHand: 4, icon: "shield" },
  ygl_needle: { id: "ygl_needle", name: "银针破邪", cost: 1, type: "attack", tag: "ygl", text: "造成 7 伤害。若敌人无护盾，额外造成 3 伤害。", damage: 7, bonusIfEnemyOpen: 3, icon: "needle" },
  ygl_medicine: { id: "ygl_medicine", name: "药炉回春", cost: 2, type: "heal", tag: "ygl", text: "恢复 9 生命并获得 5 护盾。", heal: 9, block: 5, icon: "leaf" },
  ygl_ward: { id: "ygl_ward", name: "辨证护体", cost: 1, type: "defense", tag: "ygl", text: "获得 7 护盾。", block: 7, icon: "shield" },
  public_blade: { id: "public_blade", public: true, name: "短刃", cost: 1, type: "attack", tag: "公共", rarity: "普通", text: "造成 6 点伤害。", damage: 6, icon: "slash" },
  public_guard: { id: "public_guard", public: true, name: "坚守", cost: 1, type: "defense", tag: "公共", rarity: "普通", text: "获得 9 点护盾。", block: 9, icon: "shield" },
  public_medkit: { id: "public_medkit", public: true, name: "急救包", cost: 1, type: "heal", tag: "公共", rarity: "普通", text: "恢复 5 点生命。", heal: 5, icon: "leaf" },
  public_scan: { id: "public_scan", public: true, name: "战术扫描", cost: 0, type: "power", tag: "公共", rarity: "普通", text: "抽 1 张牌。", draw: 1, icon: "eye" },
  public_crystal: { id: "public_crystal", public: true, name: "充能水晶", cost: 1, type: "power", tag: "公共", rarity: "稀有", text: "获得 2 点能量。", energy: 2, icon: "star" },
  public_blast: { id: "public_blast", public: true, name: "共鸣爆破", cost: 2, type: "attack", tag: "公共", rarity: "稀有", text: "造成 14 点伤害。", damage: 14, icon: "bolt" },
  public_plating: { id: "public_plating", public: true, name: "临时装甲", cost: 2, type: "defense", tag: "公共", rarity: "稀有", text: "获得 16 点护盾。", block: 16, icon: "wall" },
  public_battery: { id: "public_battery", public: true, name: "备用电池", cost: 0, type: "power", tag: "公共", rarity: "稀有", text: "获得 1 能量。", energy: 1, icon: "coin" },
  public_cleanse: { id: "public_cleanse", public: true, name: "清醒剂", cost: 1, type: "heal", tag: "公共", rarity: "稀有", text: "恢复 4 生命，抽 1 张牌。", heal: 4, draw: 1, icon: "leaf" },
  public_counter: { id: "public_counter", public: true, name: "反击姿态", cost: 2, type: "power", tag: "公共", rarity: "史诗", text: "获得 8 护盾并造成 8 伤害。", block: 8, damage: 8, icon: "hammer" }
};

const publicPool = ["public_blade", "public_guard", "public_medkit", "public_scan", "public_crystal", "public_blast", "public_plating", "public_battery", "public_cleanse", "public_counter"];
const roles = {
  yyj: { id: "yyj", name: "yyj", hp: 100, energy: 5, location: "大连海事", mechanism: "海洋打捞", avatar: "assets/avatars/yyj.png", deck: ["strike", "guard", "guard", "breathe", "yyj_hook", "yyj_hook", "yyj_tide", "yyj_tide", "yyj_salvage", "yyj_salvage"] },
  xcc: { id: "xcc", name: "xcc", hp: 100, energy: 5, location: "自动化研究所", mechanism: "脑机接口", avatar: "assets/avatars/xcc.png", deck: ["strike", "strike", "guard", "breathe", "breathe", "xcc_interface", "xcc_interface", "xcc_pulse", "xcc_pulse", "xcc_firewall"] },
  tc: { id: "tc", name: "tc", hp: 100, energy: 5, location: "日本", mechanism: "卖国", avatar: "assets/avatars/tc.png", deck: ["strike", "strike", "guard", "breathe", "tc_sakura", "tc_sakura", "tc_bargain", "tc_bargain", "tc_receipt", "tc_receipt"] },
  ygl: { id: "ygl", name: "ygl", hp: 100, energy: 5, location: "中医药", mechanism: "瞄准恶魔", avatar: "assets/avatars/ygl.png", deck: ["strike", "guard", "guard", "breathe", "ygl_needle", "ygl_needle", "ygl_needle", "ygl_medicine", "ygl_medicine", "ygl_ward"] },
  dq: { id: "dq", name: "DQ", hp: 100, energy: 5, location: "填海大陆", mechanism: "叹气", avatar: "assets/avatars/dq.png", deck: ["strike", "strike", "guard", "guard", "breathe", "dq_sigh", "dq_sigh", "dq_landfill", "dq_landfill", "dq_continent"] }
};

const rooms = new Map();

function id() {
  return crypto.randomBytes(9).toString("hex");
}

function roomCode() {
  let code = "";
  do {
    code = crypto.randomBytes(3).toString("hex").toUpperCase();
  } while (rooms.has(code));
  return code;
}

function shuffle(list) {
  for (let index = list.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(Math.random() * (index + 1));
    [list[index], list[swapIndex]] = [list[swapIndex], list[index]];
  }
  return list;
}

function samplePublicCards(amount) {
  return shuffle([...publicPool]).slice(0, amount);
}

function cloneCard(cardId) {
  return { ...cardLibrary[cardId], uid: `${cardId}-${id()}` };
}

function freshFlags() {
  return {
    cardsPlayed: 0,
    damageDealt: false,
    powerPlayed: false,
    publicPlayed: false,
    xccTriggered: false,
    tcDiscountUsed: false,
    tcExtraDiscount: 0
  };
}

function createCombatant(player) {
  const role = roles[player.roleId];
  const deck = shuffle([...role.deck, ...samplePublicCards(3)].map(cloneCard));
  const combatant = {
    seat: player.seat,
    playerId: player.id,
    roleId: role.id,
    hp: role.hp,
    maxHp: role.hp,
    block: 0,
    energy: role.energy,
    maxEnergy: role.energy,
    deck,
    discard: [],
    hand: [],
    flags: freshFlags(),
    cursed: false
  };
  drawCards(null, combatant, 5);
  return combatant;
}

function drawCards(room, combatant, amount) {
  for (let count = 0; count < amount; count += 1) {
    if (!combatant.deck.length) {
      combatant.deck = shuffle(combatant.discard.splice(0));
      if (room) pushLog(room, `${roles[combatant.roleId].name} 洗回弃牌堆。`);
      if (combatant.deck.length && combatant.roleId === "yyj") {
        const before = combatant.hp;
        combatant.hp = Math.min(combatant.maxHp, combatant.hp + 3);
        if (room) pushLog(room, `yyj 海洋打捞触发，恢复 ${combatant.hp - before} 生命。`);
      }
    }
    const card = combatant.deck.pop();
    if (card) combatant.hand.push(card);
  }
}

function pushLog(room, message) {
  room.log.unshift(message);
  room.log = room.log.slice(0, 40);
  room.lastEffect = message;
}

function getCost(card, actor) {
  let cost = card.cost;
  if (card.public && actor.roleId === "tc" && !actor.flags.tcDiscountUsed) cost -= 1;
  if (card.public && actor.flags.tcExtraDiscount > 0) cost -= actor.flags.tcExtraDiscount;
  return Math.max(0, cost);
}

function absorbDamage(target, amount) {
  const blocked = Math.min(target.block, amount);
  target.block -= blocked;
  const taken = amount - blocked;
  target.hp = Math.max(0, target.hp - taken);
  return taken;
}

function startMatch(room) {
  if (room.players.some(player => !player || !player.roleId)) return;
  room.status = "active";
  room.turn = 1;
  room.current = 0;
  room.winner = null;
  room.combatants = room.players.map(createCombatant);
  room.log = [];
  pushLog(room, "双方选角完成，PVP 对战开始。");
  pushLog(room, `${roles[room.combatants[0].roleId].name} 先手。`);
}

function currentPair(room) {
  const actor = room.combatants[room.current];
  const target = room.combatants[1 - room.current];
  return { actor, target };
}

function checkGameEnd(room) {
  const defeated = room.combatants.find(combatant => combatant.hp <= 0);
  if (!defeated) return false;
  room.status = "finished";
  room.winner = 1 - defeated.seat;
  pushLog(room, `${roles[room.combatants[room.winner].roleId].name} 获胜。`);
  return true;
}

function playCard(room, playerId, uid) {
  if (room.status !== "active") throw new Error("对局尚未开始");
  const { actor, target } = currentPair(room);
  if (actor.playerId !== playerId) throw new Error("还没轮到你");
  const index = actor.hand.findIndex(card => card.uid === uid);
  if (index < 0) throw new Error("找不到这张手牌");
  const card = actor.hand[index];
  const cost = getCost(card, actor);
  if (cost > actor.energy) throw new Error("能量不足");

  actor.energy -= cost;
  actor.hand.splice(index, 1);
  actor.discard.push(card);
  actor.flags.cardsPlayed += 1;
  if (card.public) {
    actor.flags.publicPlayed = true;
    if (actor.roleId === "tc") actor.flags.tcDiscountUsed = true;
  }
  if (card.type === "power") actor.flags.powerPlayed = true;

  const parts = [];
  if (card.pierce) {
    const stripped = Math.min(target.block, card.pierce);
    target.block -= stripped;
    parts.push(`削去 ${stripped} 护盾`);
  }

  let damage = card.damage || 0;
  if (card.hits) damage *= card.hits;
  if (card.bonusIfBlocked && actor.block > 0) damage += card.bonusIfBlocked;
  if (card.bonusIfPower && actor.flags.powerPlayed) damage += card.bonusIfPower;
  if (card.bonusIfPublic && actor.flags.publicPlayed) damage += card.bonusIfPublic;
  if (card.bonusIfEnemyOpen && target.block === 0) damage += card.bonusIfEnemyOpen;
  if (actor.roleId === "ygl" && card.type === "attack" && target.block === 0) damage += 3;
  if (damage) {
    const taken = absorbDamage(target, damage);
    actor.flags.damageDealt = true;
    parts.push(`造成 ${taken} 伤害`);
  }

  let block = card.block || 0;
  if (card.bonusBlockIfPublicHand && actor.hand.some(item => item.public)) block += card.bonusBlockIfPublicHand;
  if (block) {
    actor.block += block;
    parts.push(`获得 ${block} 护盾`);
  }
  if (card.heal) {
    const before = actor.hp;
    actor.hp = Math.min(actor.maxHp, actor.hp + card.heal);
    parts.push(`恢复 ${actor.hp - before} 生命`);
  }
  if (card.energy) {
    actor.energy = Math.min(actor.maxEnergy + 2, actor.energy + card.energy);
    parts.push(`回复 ${card.energy} 能量`);
  }
  if (card.draw) {
    drawCards(room, actor, card.draw);
    parts.push(`抽 ${card.draw} 张牌`);
  }
  if (card.drawIfNoDamage && !actor.flags.damageDealt) {
    drawCards(room, actor, card.drawIfNoDamage);
    parts.push(`额外抽 ${card.drawIfNoDamage} 张牌`);
  }
  if (card.publicDiscount) {
    actor.flags.tcExtraDiscount += card.publicDiscount;
    parts.push(`下一张公共牌费用 -${card.publicDiscount}`);
  }
  if (actor.roleId === "xcc" && card.type === "power" && !actor.flags.xccTriggered) {
    actor.flags.xccTriggered = true;
    drawCards(room, actor, 1);
    parts.push("脑机接口额外抽 1 张牌");
  }

  pushLog(room, `${roles[actor.roleId].name} 打出「${card.name}」，${parts.join("，")}。`);
  checkGameEnd(room);
}

function endTurn(room, playerId) {
  if (room.status !== "active") throw new Error("对局尚未开始");
  const { actor } = currentPair(room);
  if (actor.playerId !== playerId) throw new Error("还没轮到你");
  if (actor.roleId === "dq" && actor.energy === 0) {
    actor.block += 7;
    pushLog(room, "DQ 叹气触发，回合结束前获得 7 护盾。");
  }
  actor.discard.push(...actor.hand.splice(0));
  room.current = 1 - room.current;
  room.turn += 1;
  const next = room.combatants[room.current];
  next.block = 0;
  next.energy = next.maxEnergy;
  next.flags = freshFlags();
  const drawAmount = next.cursed ? 4 : 5;
  next.cursed = false;
  if (!next.hand.length) drawCards(room, next, drawAmount);
  pushLog(room, `轮到 ${roles[next.roleId].name}。`);
}

function publicPlayer(room, player, viewerId) {
  return {
    seat: player.seat,
    roleId: player.roleId || null,
    connected: Boolean(player.connected),
    you: player.id === viewerId
  };
}

function publicCombatant(combatant) {
  return {
    seat: combatant.seat,
    roleId: combatant.roleId,
    hp: combatant.hp,
    maxHp: combatant.maxHp,
    block: combatant.block,
    energy: combatant.energy,
    maxEnergy: combatant.maxEnergy,
    deckCount: combatant.deck.length,
    discardCount: combatant.discard.length,
    handCount: combatant.hand.length
  };
}

function view(room, playerId) {
  const seat = room.players.findIndex(player => player?.id === playerId);
  const base = {
    room: room.code,
    seat,
    status: room.status,
    players: room.players.map(player => publicPlayer(room, player, playerId)),
    log: room.log,
    lastEffect: room.lastEffect,
    gameOver: room.status === "finished",
    winner: room.winner,
    winnerName: room.winner == null || !room.combatants ? "" : roles[room.combatants[room.winner].roleId].name
  };
  if (room.status === "active" || room.status === "finished") {
    const self = room.combatants[seat];
    const opponent = room.combatants[1 - seat];
    base.self = publicCombatant(self);
    base.opponent = publicCombatant(opponent);
    base.hand = self.hand.map(card => ({ ...card, cost: getCost(card, self) }));
    base.yourTurn = room.current === seat && room.status === "active";
    base.activeName = roles[room.combatants[room.current].roleId].name;
  }
  return base;
}

function broadcast(room) {
  room.clients.forEach((response, playerId) => {
    response.write(`data: ${JSON.stringify(view(room, playerId))}\n\n`);
  });
}

function createRoom() {
  const code = roomCode();
  const playerId = id();
  const room = {
    code,
    status: "lobby",
    players: [{ id: playerId, seat: 0, connected: true, roleId: null }, { id: null, seat: 1, connected: false, roleId: null }],
    combatants: null,
    current: 0,
    turn: 0,
    winner: null,
    log: ["房间已创建，等待另一名玩家加入。"],
    lastEffect: "",
    clients: new Map()
  };
  rooms.set(code, room);
  return { room, playerId, seat: 0 };
}

function getRoom(code) {
  const room = rooms.get(String(code || "").toUpperCase());
  if (!room) throw new Error("房间不存在");
  return room;
}

function joinRoom(code) {
  const room = getRoom(code);
  if (room.players[1].id) throw new Error("房间已满");
  const playerId = id();
  room.players[1] = { id: playerId, seat: 1, connected: true, roleId: null };
  pushLog(room, "玩家 2 已加入房间。");
  return { room, playerId, seat: 1 };
}

function ensurePlayer(room, playerId) {
  const player = room.players.find(item => item.id === playerId);
  if (!player) throw new Error("玩家身份无效");
  return player;
}

function json(response, status, payload) {
  response.writeHead(status, { "Content-Type": "application/json; charset=utf-8" });
  response.end(JSON.stringify(payload));
}

function readBody(request) {
  return new Promise((resolve, reject) => {
    let body = "";
    request.on("data", chunk => {
      body += chunk;
      if (body.length > 1024 * 1024) request.destroy();
    });
    request.on("end", () => {
      try {
        resolve(body ? JSON.parse(body) : {});
      } catch (error) {
        reject(error);
      }
    });
  });
}

function serveStatic(request, response) {
  const url = new URL(request.url, `http://${request.headers.host}`);
  const pathname = decodeURIComponent(url.pathname === "/" ? "/index.html" : url.pathname);
  const filePath = path.normalize(path.join(ROOT, pathname));
  if (!filePath.startsWith(ROOT)) {
    response.writeHead(403);
    response.end("Forbidden");
    return;
  }
  fs.readFile(filePath, (error, data) => {
    if (error) {
      response.writeHead(404);
      response.end("Not found");
      return;
    }
    const ext = path.extname(filePath).toLowerCase();
    const types = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css", ".png": "image/png" };
    response.writeHead(200, { "Content-Type": types[ext] || "application/octet-stream" });
    response.end(data);
  });
}

const server = http.createServer(async (request, response) => {
  const url = new URL(request.url, `http://${request.headers.host}`);
  try {
    if (request.method === "GET" && url.pathname === "/api/events") {
      const room = getRoom(url.searchParams.get("room"));
      const playerId = url.searchParams.get("playerId");
      ensurePlayer(room, playerId);
      response.writeHead(200, {
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache",
        Connection: "keep-alive"
      });
      room.clients.set(playerId, response);
      response.write(`data: ${JSON.stringify(view(room, playerId))}\n\n`);
      request.on("close", () => room.clients.delete(playerId));
      return;
    }
    if (request.method === "GET" && url.pathname === "/api/state") {
      const room = getRoom(url.searchParams.get("room"));
      const playerId = url.searchParams.get("playerId");
      ensurePlayer(room, playerId);
      json(response, 200, view(room, playerId));
      return;
    }
    if (request.method === "POST" && url.pathname === "/api/create") {
      const result = createRoom();
      json(response, 200, { room: result.room.code, playerId: result.playerId, seat: result.seat });
      return;
    }
    if (request.method === "POST" && url.pathname === "/api/join") {
      const body = await readBody(request);
      const result = joinRoom(body.room);
      broadcast(result.room);
      json(response, 200, { room: result.room.code, playerId: result.playerId, seat: result.seat });
      return;
    }
    if (request.method === "POST" && url.pathname === "/api/select") {
      const body = await readBody(request);
      const room = getRoom(body.room);
      const player = ensurePlayer(room, body.playerId);
      if (!roles[body.roleId]) throw new Error("角色不存在");
      if (room.status !== "lobby") throw new Error("对局已经开始");
      player.roleId = body.roleId;
      pushLog(room, `玩家 ${player.seat + 1} 选择了 ${roles[body.roleId].name}。`);
      startMatch(room);
      broadcast(room);
      json(response, 200, view(room, body.playerId));
      return;
    }
    if (request.method === "POST" && url.pathname === "/api/action") {
      const body = await readBody(request);
      const room = getRoom(body.room);
      ensurePlayer(room, body.playerId);
      if (body.type === "play") playCard(room, body.playerId, body.uid);
      if (body.type === "end") endTurn(room, body.playerId);
      broadcast(room);
      json(response, 200, view(room, body.playerId));
      return;
    }
    if (request.method === "GET") {
      serveStatic(request, response);
      return;
    }
    json(response, 405, { error: "Method not allowed" });
  } catch (error) {
    json(response, 400, { error: error.message || "请求失败" });
  }
});

server.listen(PORT, "0.0.0.0", () => {
  console.log(`PVP server running at http://localhost:${PORT}`);
});
