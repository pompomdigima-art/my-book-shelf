/**
 * dinoTrackSurprise.js (Global / Non-Module 版本)
 * 掛載於 window.DinoTrackSurprise，讓一般 <script src="..."> 也能直接使用。
 */
((global) => {
  'use strict';

  const COMPANION_POOL = ['none', 'cat', 'dog', 'dino2'];

  function pickRandomCompanion(rng = Math.random) {
    const idx = Math.floor(rng() * COMPANION_POOL.length);
    return COMPANION_POOL[idx] ?? 'none';
  }

  function resolveWeatherOutfit({
    weatherType = 'clear',
    temperatureC = null,
    now = new Date(),
  } = {}) {
    const month = now.getMonth() + 1;
    const isSummerMonth = month >= 6 && month <= 8;
    const isHotTemp = typeof temperatureC === 'number' && temperatureC >= 30;

    if (weatherType === 'rain') {
      return {
        mode: 'rain',
        outfit: 'raincoat',
        particle: 'rain',
        hotSummer: false,
      };
    }

    if (weatherType === 'snow') {
      return {
        mode: 'snow',
        outfit: 'beanie',
        particle: 'snow',
        hotSummer: false,
      };
    }

    if (weatherType === 'hot' || isHotTemp || isSummerMonth) {
      return {
        mode: 'summer_hot',
        outfit: 'swim_ring',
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

  class DinoTrackController {
    constructor(canvas, options = {}) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.rng = options.rng ?? Math.random;

      this.style = options.style ?? 'pixel'; // [v3.1.4] 'pixel' (8-Bit 像素風) | 'retro' (歐風復古手繪風)
      this.companion = options.companion ?? pickRandomCompanion(this.rng);
      this.weatherState = resolveWeatherOutfit(options.weather ?? {});
      this.floatingTexts = []; // [v3.1.4] 浮動文字特效陣列

      this.treeCount = options.treeCount ?? 3;
      this.trees = this._createSparseTrees(this.treeCount);

      this.gait = 'walk';
      this.gaitTimer = this._nextGaitDuration('walk');
      this.distance = 0;
      this.stridePhase = 0;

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
        return 1.6 + this.rng() * 1.2;
      }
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

        const dinoX = Math.min(rect.width * 0.44, 220);
        const nearCompanion = this.companion !== 'none' && Math.abs(clickX - (dinoX - 52)) < 36;

        iif (this.jumpHeight <= 1) {
          this.jumpVelocity = isDoubleTap || nearCompanion ? 340 : 230;
        }
        if (isDoubleTap || nearCompanion) {
          this.happyTimer = 1.6;
        }

        // [v3.1.4] 專屬點擊驚喜浮動文字特效 (+1 UP vs 📖 ✨)
        const effectTxt = this.style === 'retro' ? '📖 ✨' : '+1 UP';
        this.floatingTexts.push({
          text: effectTxt,
          x: dinoX,
          y: (rect.height || 52) - 42,
          alpha: 1.0,
          vy: -32
        });
      };
      this.canvas.addEventListener('pointerdown', this._onPointerDown);
    }

    update(dt) {
      // [v3.1.4] 更新浮動文字位置與淡出
      for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
        const ft = this.floatingTexts[i];
        ft.y += ft.vy * dt;
        ft.alpha -= dt * 1.25;
        if (ft.alpha <= 0) {
          this.floatingTexts.splice(i, 1);
        }
      }

      this.gaitTimer -= dt;
      if (this.gaitTimer <= 0) {
        this.gait = this.gait === 'walk' ? 'jog' : 'walk';
        this.gaitTimer = this._nextGaitDuration(this.gait);
      }

      const speedPxPerSec = this.gait === 'jog' ? 115 : 52;
      const strideFreq = this.gait === 'jog' ? 14 : 7.2;

      this.distance += speedPxPerSec * dt;
      this.stridePhase += strideFreq * dt;

      // [ 跑道比例] 依畫布高度換算縮放係數，讓跳躍高度隨跑道等比收斂
      const scaleH = Math.max(0.45, (this.canvas.height || 44) / 56);
      if (this.jumpHeight > 0 || this.jumpVelocity > 0) {
        this.jumpHeight += this.jumpVelocity * scaleH * dt;
        this.jumpVelocity -= 780 * dt;
        if (this.jumpHeight <= 0) {
          this.jumpHeight = 0;
          this.jumpVelocity = 0;
        }
      }

      if (this.happyTimer > 0) {
        this.happyTimer = Math.max(0, this.happyTimer - dt);
      }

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

    // [STEP 2 - 跑道比例] 以畫布高度 h 為基準等比繪製地面、樹、夥伴、恐龍與粒子
    render() {
      const { width: w, height: h } = this.canvas;
      const ctx = this.ctx;
      ctx.clearRect(0, 0, w, h);

      const s = Math.max(0.42, h / 58);
      const groundY = Math.round(h * 0.8);
      const dinoX = Math.min(w * 0.56, Math.max(64 * s, w - 36 * s));
      const bobY = Math.abs(Math.sin(this.stridePhase)) * (this.gait === 'jog' ? -3.2 * s : -1.5 * s);
      const dinoY = groundY - this.jumpHeight + bobY;

      ctx.fillStyle = this.weatherState.hotSummer ? '#FFF7E6' : '#F4F8FB';
      ctx.fillRect(0, 0, w, groundY);

      for (const tree of this.trees) {
        const span = w + 120 * s;
        const rawX = (((tree.ratioX * span - this.distance * 0.25) % span) + span) % span - 60 * s;
        this._drawSparseTree(ctx, rawX, groundY, tree.scale * s * 0.72);
      }

      ctx.fillStyle = this.weatherState.hotSummer ? '#E8D8B5' : '#DCE5EC';
      ctx.fillRect(0, groundY, w, h - groundY);

      ctx.strokeStyle = '#9FB0BE';
      ctx.lineWidth = Math.max(1, 1.5 * s);
      const dashStep = Math.max(24, 42 * s);
      const offset = -(this.distance % dashStep);
      for (let x = offset; x < w; x += dashStep) {
        ctx.beginPath();
        ctx.moveTo(x, groundY + Math.max(4, h * 0.1));
        ctx.lineTo(x + 14 * s, groundY + Math.max(4, h * 0.1));
        ctx.stroke();
      }

      if (this.companion !== 'none') {
        const compOffset = (this.gait === 'jog' ? 32 : 38) * s;
        const compX = Math.max(18 * s, dinoX - compOffset);
        const compBob = Math.abs(Math.sin(this.stridePhase * 1.15 + 0.8)) * (this.gait === 'jog' ? -2.8 * s : -1.2 * s);
        this._drawCompanion(ctx, this.companion, compX, groundY + compBob, this.weatherState.outfit, s * 0.78);
      }

      this._drawDino(ctx, dinoX, dinoY, {
        color: '#58A67C',
        outfit: this.weatherState.outfit,
        happy: this.happyTimer > 0 || this.gait === 'jog',
        stridePhase: this.stridePhase,
        scale: s * 0.72,
      });

      this._drawParticles(ctx, w, groundY, s);

      // [v3.1.4] 繪製專屬漂浮特效文字
      for (const ft of this.floatingTexts) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, ft.alpha);
        ctx.fillStyle = this.style === 'retro' ? '#5D4037' : '#22C55E';
        ctx.font = this.style === 'retro' ? 'bold 14px "Georgia", serif' : 'bold 13px monospace';
        ctx.fillText(ft.text, ft.x - 10, ft.y);
        ctx.restore();
      }
    }

    _drawSparseTree(ctx, x, groundY, scale) {
      ctx.save();
      ctx.translate(x, groundY);
      ctx.scale(scale, scale);

      ctx.fillStyle = '#9C7A5B';
      ctx.fillRect(-3.5, -22, 7, 22);

      ctx.fillStyle = '#87B88E';
      ctx.beginPath();
      ctx.arc(0, -29, 13, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }

    _drawDino(ctx, x, y, { color, outfit, happy, stridePhase, scale = 0.72 }) {
      ctx.save();
      ctx.translate(x, y);

      // [v3.1.4] 8-Bit 極簡像素風 (A) 繪製邏輯
      if (this.style === 'pixel') {
        ctx.scale(scale * 1.1, scale * 1.1);
        ctx.fillStyle = '#4CAF50';
        ctx.fillRect(-12, -26, 20, 16); // 像素身體
        ctx.fillRect(2, -40, 16, 16);   // 像素頭部

        const legSwing = Math.sin(stridePhase) > 0 ? 3 : -3;
        ctx.fillRect(-10 + legSwing, -10, 5, 10);
        ctx.fillRect(2 - legSwing, -10, 5, 10);

        // 像素眼睛
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(10, -36, 4, 4);
        ctx.fillStyle = '#000000';
        ctx.fillRect(12, -34, 2, 2);

        // 像素配件
        if (outfit === 'raincoat') {
          ctx.fillStyle = '#FFEB3B';
          ctx.fillRect(-13, -27, 22, 18);
        } else if (outfit === 'beanie') {
          ctx.fillStyle = '#E53935';
          ctx.fillRect(2, -44, 16, 5);
        }
        ctx.restore();
        return;
      }

      // [v3.1.4] 歐風復古手繪風 (D) 繪製邏輯（帶圓眼鏡與手持小書本）
      const scaleX = scale * 0.9;
      const scaleY = scale * 1.08;
      ctx.scale(scaleX, scaleY);

      // 身體（暖綠色手繪質感）
      ctx.fillStyle = '#558B2F';
      ctx.beginPath();
      ctx.ellipse(-5, -22, 14.5, 13.5, -0.18, 0, Math.PI * 2);
      ctx.fill();

      // 頭部
      ctx.beginPath();
      ctx.roundRect(5, -41, 17, 16, 7);
      ctx.fill();

      const legSwing = Math.sin(stridePhase) * 5;
      ctx.fillStyle = '#558B2F';
      ctx.fillRect(-9 + legSwing, -10, 5.5, 10);
      ctx.fillRect(4 - legSwing, -10, 5.5, 10);
      
      // 復古圓框眼鏡
      ctx.strokeStyle = '#3E2723';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(15, -34, 4.5, 0, Math.PI * 2);
      ctx.stroke();

      // 歐風捧書本
      ctx.fillStyle = '#8D6E63';
      ctx.fillRect(2, -22, 10, 13);
      ctx.fillStyle = '#FFF8E1';
      ctx.fillRect(4, -20, 8, 11);

      // 配件
      if (outfit === 'raincoat') {
        ctx.fillStyle = 'rgba(255, 212, 59, 0.9)';
        ctx.beginPath();
        ctx.ellipse(-5, -20, 17, 11, -0.12, 0, Math.PI * 2);
        ctx.fill();
      } else if (outfit === 'beanie') {
        ctx.fillStyle = '#D84315';
        ctx.beginPath();
        ctx.arc(13, -40, 9.5, Math.PI, 0);
        ctx.fill();
      }

      ctx.restore();
    }

    _drawCompanion(ctx, kind, x, y, outfit, scale = 0.78) {
      if (kind === 'dino2') {
        this._drawDino(ctx, x, y, {
          color: '#7B9ACC',
          outfit,
          happy: false,
          stridePhase: this.stridePhase * 1.1 + 0.5,
          scale: scale * 0.86,
        });
        return;
      }

      ctx.save();
      ctx.translate(x, y);
      ctx.scale(0.9, 1.06);

      const bodyColor = kind === 'cat' ? '#F2A65A' : '#C89D7C';
      ctx.fillStyle = bodyColor;
      ctx.beginPath();
      ctx.ellipse(0, -12, 11, 7.5, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.beginPath();
      ctx.arc(8, -18, 6.5, 0, Math.PI * 2);
      ctx.fill();

      if (kind === 'cat') {
        ctx.beginPath();
        ctx.moveTo(4.5, -23);
        ctx.lineTo(7.5, -29);
        ctx.lineTo(10.5, -23);
        ctx.closePath();
        ctx.fill();
      } else {
        ctx.fillStyle = '#8C6239';
        ctx.beginPath();
        ctx.ellipse(12, -16, 2.8, 5.5, 0.25, 0, Math.PI * 2);
        ctx.fill();
      }

      if (outfit === 'beanie') {
        ctx.fillStyle = '#E05A47';
        ctx.beginPath();
        ctx.arc(8, -23, 6, Math.PI, 0);
        ctx.fill();
      } else if (outfit === 'raincoat') {
        ctx.fillStyle = 'rgba(255, 212, 59, 0.85)';
        ctx.beginPath();
        ctx.ellipse(0, -12, 11.5, 7.5, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    }

    _drawParticles(ctx, w, groundY, scale = 1) {
      const kind = this.weatherState.particle;
      if (kind === 'none') return;

      for (const p of this.particles) {
        const px = p.x * w;
        const py = p.y * groundY;
        if (kind === 'rain') {
          ctx.strokeStyle = 'rgba(74, 144, 226, 0.65)';
          ctx.lineWidth = Math.max(1, 1.4 * scale);
          ctx.beginPath();
          ctx.moveTo(px, py);
          ctx.lineTo(px - 2.5 * scale, py + 7 * scale);
          ctx.stroke();
        } else if (kind === 'snow') {
          ctx.fillStyle = '#FFFFFF';
          ctx.strokeStyle = '#CBD5E1';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.arc(px, py, Math.max(1.8, 2.8 * scale), 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        } else if (kind === 'sun_sparkle') {
          ctx.fillStyle = 'rgba(255, 193, 7, 0.55)';
          ctx.beginPath();
          ctx.arc(px, py, Math.max(1.5, 2.2 * scale), 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
  }
    
  global.DinoTrackSurprise = {
    pickRandomCompanion,
    resolveWeatherOutfit,
    DinoTrackController,
  };
})(window);
