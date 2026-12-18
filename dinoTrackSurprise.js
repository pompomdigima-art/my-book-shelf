/**
 * dinoTrackSurprise.js
 * 恐龍持續慢走不刻意停頓、偶爾小跑一下、背景樹少留白多；
 * 支援下雨雨衣、下雪毛帽、高溫或 6～8 月泳圈，以及隨機抽選跟隨夥伴（單飛／貓／狗／第二隻恐龍）。
 */

const COMPANION_POOL = ['none', 'cat', 'dog', 'dino2'];

export function pickRandomCompanion(rng = Math.random) {
  const idx = Math.floor(rng() * COMPANION_POOL.length);
  return COMPANION_POOL[idx] ?? 'none';
}

/**
 * 判斷目前天氣與季節穿搭：
 * - 雨天：穿雨衣 + 下雨
 * - 雪天：戴毛帽 + 下雪
 * - 夏天太熱：氣溫 >= 30°C 或月份在 6～8 月，套泳圈 + 夏日氛圍
 */
export function resolveWeatherOutfit({
  weatherType = 'clear', // 'clear' | 'rain' | 'snow' | 'hot'
  temperatureC = null,
  now = new Date(),
} = {}) {
  const month = now.getMonth() + 1; // 1 ~ 12
  const isSummerMonth = month >= 6 && month <= 8;
  const isHotTemp = typeof temperatureC === 'number' && temperatureC >= 30;

  if (weatherType === 'rain') {
    return {
      mode: 'rain',
      outfit: 'raincoat', // 雨衣
      particle: 'rain',
      hotSummer: false,
    };
  }

  if (weatherType === 'snow') {
    return {
      mode: 'snow',
      outfit: 'beanie', // 毛帽
      particle: 'snow',
      hotSummer: false,
    };
  }

  if (weatherType === 'hot' || isHotTemp || isSummerMonth) {
    return {
      mode: 'summer_hot',
      outfit: 'swim_ring', // 泳圈
      particle: 'sun_sparkle',
      hotSummer: true,
    };
  }

  return {
    mode: 'clear',
    outfit: 'none',
    particle: 'none',
    hotSummer: false,
  };
}

export class DinoTrackController {
  constructor(canvas, options = {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.rng = options.rng ?? Math.random;

    // 每次進入跑道或重新抽籤時，隨機決定跟隨夥伴
    this.companion = options.companion ?? pickRandomCompanion(this.rng);
    this.weatherState = resolveWeatherOutfit(options.weather ?? {});

    // 樹的數量刻意精簡（預設 3 棵，間距拉開，保留大量天空與跑道留白）
    this.treeCount = options.treeCount ?? 3;
    this.trees = this._createSparseTrees(this.treeCount);

    // 移動節奏：一直往前走（不刻意停頓），偶爾切換成「小跑一下」
    this.gait = 'walk'; // 'walk' | 'jog'
    this.gaitTimer = this._nextGaitDuration('walk');
    this.distance = 0;
    this.stridePhase = 0;

    // 點擊跳躍與連點／夥伴互動彩蛋
    this.jumpVelocity = 0;
    this.jumpHeight = 0;
    this.happyTimer = 0;
    this.lastTapTime = 0;

    this.particles = this._initParticles(this.weatherState.particle);
    this._rafId = null;
    this._lastTime = null;

    this._bindEvents();
  }

  setWeather(weatherInput = {}) {
    this.weatherState = resolveWeatherOutfit(weatherInput);
    this.particles = this._initParticles(this.weatherState.particle);
  }

  rerollCompanion() {
    this.companion = pickRandomCompanion(this.rng);
    this.happyTimer = 1.2;
  }

  start() {
    if (this._rafId) return;
    this._lastTime = performance.now();
    const tick = (now) => {
      const dt = Math.min((now - this._lastTime) / 1000, 0.05);
      this._lastTime = now;
      this.update(dt);
      this.render();
      this._rafId = requestAnimationFrame(tick);
    };
    this._rafId = requestAnimationFrame(tick);
  }

  stop() {
    if (this._rafId) {
      cancelAnimationFrame(this._rafId);
      this._rafId = null;
    }
  }

  destroy() {
    this.stop();
    this.canvas.removeEventListener('pointerdown', this._onPointerDown);
  }

  _nextGaitDuration(gait) {
    if (gait === 'jog') {
      // 小跑一下持續約 1.6 ~ 2.8 秒，隨後回到悠閒慢走
      return 1.6 + this.rng() * 1.2;
    }
    // 慢走持續約 5 ~ 9 秒，偶爾切換小跑
    return 5.0 + this.rng() * 4.0;
  }

  _createSparseTrees(count) {
    const list = [];
    for (let i = 0; i < count; i++) {
      list.push({
        ratioX: i / Math.max(count, 1) + this.rng() * 0.12,
        scale: 0.78 + this.rng() * 0.24,
      });
    }
    return list;
  }

  _initParticles(kind) {
    if (kind === 'none') return [];
    const count = kind === 'rain' ? 28 : kind === 'snow' ? 22 : 10;
    return Array.from({ length: count }, () => ({
      x: this.rng(),
      y: this.rng(),
      speed: kind === 'rain' ? 0.75 + this.rng() * 0.35 : 0.14 + this.rng() * 0.12,
      drift: (this.rng() - 0.5) * 0.08,
    }));
  }

  _bindEvents() {
    this._onPointerDown = (e) => {
      const rect = this.canvas.getBoundingClientRect();
      const clickX = e.clientX - rect.left;
      const now = performance.now();
      const isDoubleTap = now - this.lastTapTime < 320;
      this.lastTapTime = now;

      // 夥伴大約在恐龍後方（左側約 52px 處），連點或點到夥伴附近會跳更高並露出開心表情
      const dinoX = Math.min(rect.width * 0.44, 220);
      const nearCompanion = this.companion !== 'none' && Math.abs(clickX - (dinoX - 52)) < 36;

      if (this.jumpHeight <= 1) {
        this.jumpVelocity = isDoubleTap || nearCompanion ? 340 : 230;
      }
      if (isDoubleTap || nearCompanion) {
        this.happyTimer = 1.6;
      }
    };
    this.canvas.addEventListener('pointerdown', this._onPointerDown);
  }

  update(dt) {
    // 1. 切換慢走 / 小跑節奏（全程持續往前走，不刻意停頓）
    this.gaitTimer -= dt;
    if (this.gaitTimer <= 0) {
      this.gait = this.gait === 'walk' ? 'jog' : 'walk';
      this.gaitTimer = this._nextGaitDuration(this.gait);
    }

    const speedPxPerSec = this.gait === 'jog' ? 115 : 52;
    const strideFreq = this.gait === 'jog' ? 14 : 7.2;

    this.distance += speedPxPerSec * dt;
    this.stridePhase += strideFreq * dt;

    // 2. 跳躍物理
    if (this.jumpHeight > 0 || this.jumpVelocity > 0) {
      this.jumpHeight += this.jumpVelocity * dt;
      this.jumpVelocity -= 780 * dt;
      if (this.jumpHeight <= 0) {
        this.jumpHeight = 0;
        this.jumpVelocity = 0;
      }
    }

    if (this.happyTimer > 0) {
      this.happyTimer = Math.max(0, this.happyTimer - dt);
    }

    // 3. 更新天氣粒子
    for (const p of this.particles) {
      if (this.weatherState.particle === 'rain') {
        p.y += p.speed * dt;
        p.x -= 0.12 * dt;
      } else if (this.weatherState.particle === 'snow') {
        p.y += p.speed * dt;
        p.x += Math.sin(this.stridePhase * 0.4 + p.y * 12) * 0.05 * dt;
      } else if (this.weatherState.particle === 'sun_sparkle') {
        p.x -= 0.04 * dt;
      }

      if (p.y > 1.05) {
        p.y = -0.05;
        p.x = this.rng();
      }
      if (p.x < -0.05) p.x = 1.05;
      if (p.x > 1.05) p.x = -0.05;
    }
  }

  render() {
    const { width: w, height: h } = this.canvas;
    const ctx = this.ctx;
    ctx.clearRect(0, 0, w, h);

    const groundY = Math.round(h * 0.78);
    const dinoX = Math.min(w * 0.45, 220);
    const bobY = Math.abs(Math.sin(this.stridePhase)) * (this.gait === 'jog' ? -5 : -2.5);
    const dinoY = groundY - this.jumpHeight + bobY;

    // 背景天空與夏日暖感
    ctx.fillStyle = this.weatherState.hotSummer ? '#FFF7E6' : '#F4F8FB';
    ctx.fillRect(0, 0, w, groundY);

    // 精簡的背景樹（留白多）
    for (const tree of this.trees) {
      const span = w + 160;
      const rawX = ((tree.ratioX * span - this.distance * 0.25) % span + span) % span - 80;
      this._drawSparseTree(ctx, rawX, groundY, tree.scale);
    }

    // 跑道地面
    ctx.fillStyle = this.weatherState.hotSummer ? '#E8D8B5' : '#DCE5EC';
    ctx.fillRect(0, groundY, w, h - groundY);

    // 跑道移動刻度線
    ctx.strokeStyle = '#9FB0BE';
    ctx.lineWidth = 2;
    const dashStep = 48;
    const offset = -(this.distance % dashStep);
    for (let x = offset; x < w; x += dashStep) {
      ctx.beginPath();
      ctx.moveTo(x, groundY + 12);
      ctx.lineTo(x + 18, groundY + 12);
      ctx.stroke();
    }

    // 跟隨夥伴（貓咪 / 狗狗 / 第二隻恐龍），同步小步頻與同款穿搭
    if (this.companion !== 'none') {
      const compOffset = this.gait === 'jog' ? 46 : 56;
      const compX = dinoX - compOffset;
      const compBob = Math.abs(Math.sin(this.stridePhase * 1.15 + 0.8)) * (this.gait === 'jog' ? -4.5 : -2);
      this._drawCompanion(ctx, this.companion, compX, groundY + compBob, this.weatherState.outfit);
    }

    // 主角恐龍 + 天氣穿搭（雨衣 / 毛帽 / 泳圈）
    this._drawDino(ctx, dinoX, dinoY, {
      color: '#58A67C',
      outfit: this.weatherState.outfit,
      happy: this.happyTimer > 0 || this.gait === 'jog',
      stridePhase: this.stridePhase,
    });

    // 天氣粒子
    this._drawParticles(ctx, w, groundY);
  }

  _drawSparseTree(ctx, x, groundY, scale) {
    ctx.save();
    ctx.translate(x, groundY);
    ctx.scale(scale, scale);

    // 樹幹
    ctx.fillStyle = '#9C7A5B';
    ctx.fillRect(-4, -28, 8, 28);

    // 簡約樹冠
    ctx.fillStyle = '#87B88E';
    ctx.beginPath();
    ctx.arc(0, -36, 16, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  _drawDino(ctx, x, y, { color, outfit, happy, stridePhase }) {
    ctx.save();
    ctx.translate(x, y);

    // 尾巴與身體
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(-6, -22, 18, 13, -0.15, 0, Math.PI * 2);
    ctx.fill();

    // 頭部
    ctx.beginPath();
    ctx.roundRect(4, -44, 22, 18, 8);
    ctx.fill();

    // 雙腳交替擺動
    const legSwing = Math.sin(stridePhase) * 6;
    ctx.fillStyle = color;
    ctx.fillRect(-10 + legSwing, -11, 6, 11);
    ctx.fillRect(4 - legSwing, -11, 6, 11);

    // 眼睛
    ctx.fillStyle = '#1F2933';
    if (happy) {
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(18, -35, 3, Math.PI, 0);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.arc(18, -35, 2.4, 0, Math.PI * 2);
      ctx.fill();
    }

    // 天氣穿搭：泳圈 / 雨衣 / 毛帽
    if (outfit === 'swim_ring') {
      ctx.strokeStyle = '#FF6B6B';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.ellipse(-4, -15, 20, 6, 0, 0, Math.PI * 2);
      ctx.stroke();
    } else if (outfit === 'raincoat') {
      ctx.fillStyle = 'rgba(255, 212, 59, 0.88)';
      ctx.beginPath();
      ctx.ellipse(-5, -22, 19, 13, -0.12, 0, Math.PI * 2);
      ctx.fill();
    } else if (outfit === 'beanie') {
      ctx.fillStyle = '#E05A47';
      ctx.beginPath();
      ctx.arc(14, -44, 11, Math.PI, 0);
      ctx.fill();
      // 毛球
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(14, -57, 4, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  _drawCompanion(ctx, kind, x, y, outfit) {
    if (kind === 'dino2') {
      this._drawDino(ctx, x, y, {
        color: '#7B9ACC',
        outfit,
        happy: false,
        stridePhase: this.stridePhase * 1.1 + 0.5,
      });
      return;
    }

    ctx.save();
    ctx.translate(x, y);

    const bodyColor = kind === 'cat' ? '#F2A65A' : '#C89D7C';
    ctx.fillStyle = bodyColor;
    ctx.beginPath();
    ctx.ellipse(0, -13, 12, 8, 0, 0, Math.PI * 2);
    ctx.fill();

    // 頭
    ctx.beginPath();
    ctx.arc(9, -20, 7, 0, Math.PI * 2);
    ctx.fill();

    // 貓耳尖尖 / 狗耳垂垂
    if (kind === 'cat') {
      ctx.beginPath();
      ctx.moveTo(5, -25);
      ctx.lineTo(8, -32);
      ctx.lineTo(11, -25);
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.fillStyle = '#8C6239';
      ctx.beginPath();
      ctx.ellipse(13, -18, 3, 6, 0.25, 0, Math.PI * 2);
      ctx.fill();
    }

    // 夥伴同款小配件
    if (outfit === 'beanie') {
      ctx.fillStyle = '#E05A47';
      ctx.beginPath();
      ctx.arc(9, -25, 6.5, Math.PI, 0);
      ctx.fill();
    } else if (outfit === 'raincoat') {
      ctx.fillStyle = 'rgba(255, 212, 59, 0.85)';
      ctx.beginPath();
      ctx.ellipse(0, -13, 12.5, 8, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  _drawParticles(ctx, w, groundY) {
    const kind = this.weatherState.particle;
    if (kind === 'none') return;

    for (const p of this.particles) {
      const px = p.x * w;
      const py = p.y * groundY;
      if (kind === 'rain') {
        ctx.strokeStyle = 'rgba(74, 144, 226, 0.65)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(px - 3, py + 9);
        ctx.stroke();
      } else if (kind === 'snow') {
        ctx.fillStyle = '#FFFFFF';
        ctx.strokeStyle = '#CBD5E1';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(px, py, 3.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else if (kind === 'sun_sparkle') {
        ctx.fillStyle = 'rgba(255, 193, 7, 0.55)';
        ctx.beginPath();
        ctx.arc(px, py, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
}
