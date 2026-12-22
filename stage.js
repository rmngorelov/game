// Draws the game on the canvas. The rest of the game works in field units; only this file
// knows about screen pixels.
const createStage = (canvas) => {
    // Field Constants
    const MIN_FIELD_WIDTH = 375;
    const MAX_FIELD_WIDTH = 640;
    const MIN_FIELD_HEIGHT = 600;
    const SHORT_SCREEN_HEIGHT = 480;
    const MIN_FIELD_HEIGHT_SHORT = 500;
    const MAX_GROUND_Y = 700;
    const PLAYER_ABOVE_GROUND = 26;
    const FORMATION_BELOW_HUD = 30;
    const FULL_DROP = 450;
    const SLOWEST_PACE = 0.6;

    // Screen Constants (in screen pixels)
    const MAX_PIXEL_RATIO = 2;
    const CONTROLS_HEIGHT = 104;
    const SIDE_ROOM = 100;
    const THIN_GROUND = 36;
    const SKY_PIXEL = 4;

    // Picture Constants
    const PICTURE_SIZE = 2.1;
    const SMALLEST_PICTURE_SIZE = 1.4;
    const GLOW_SIZE = 4;
    const TEXT_SIZE = PICTURE_SIZE * 8;
    const TEXT_RISE = 34;

    // Effect Constants
    const MAX_PARTICLES = 260;
    const STAR_COUNT = 80;
    const SHAKE_FADE = 9;
    const FONT = 'Arcade, monospace';

    const context = canvas.getContext('2d', { alpha: false });
    const isCalm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const sky = document.createElement('canvas');
    const tiles = new Map();
    const classicShip = new Image();

    const view = { width: 0, height: 0, ratio: 1, scale: 1, left: 0, pixel: 2, isSimple: false };
    const field = { width: 400, height: 680, groundY: 580, playerY: 554, formationY: 110, hasSideRoom: false, pace: 1 };
    const effects = { particles: [], texts: [], rings: [], zaps: [], ghosts: [], shake: 0, flash: null };
    const stars = [];
    let sector = null;
    let groundScroll = 0;

    setSector(0);

    classicShip.onload = () => console.log('Classic ship picture is ready');
    classicShip.onerror = () => console.log('Failed to load ship.png, drawing the Viper instead');
    classicShip.src = 'ship.png';

    // ====================================
    // Size
    // ====================================

    function resize(hudBottom) {
        const box = canvas.getBoundingClientRect();
        view.width = box.width;
        view.height = box.height;
        view.ratio = Math.min(window.devicePixelRatio || 1, MAX_PIXEL_RATIO);

        // Pick the zoom that makes every picture pixel a whole number of screen pixels
        const minHeight = box.height < SHORT_SCREEN_HEIGHT ? MIN_FIELD_HEIGHT_SHORT : MIN_FIELD_HEIGHT;
        const idealScale = Math.min(box.width / MIN_FIELD_WIDTH, box.height / minHeight);
        const smallest = Math.ceil(SMALLEST_PICTURE_SIZE * view.ratio);
        view.pixel = Math.max(smallest, Math.floor(idealScale * PICTURE_SIZE * view.ratio + 0.05));
        view.scale = view.pixel / (PICTURE_SIZE * view.ratio);
        if (view.isSimple) {
            const fewer = Math.ceil(view.pixel / 2);
            view.ratio *= fewer / view.pixel;
            view.pixel = fewer;
        }
        canvas.width = Math.round(box.width * view.ratio);
        canvas.height = Math.round(box.height * view.ratio);

        field.width = Math.min(box.width / view.scale, MAX_FIELD_WIDTH);
        field.height = box.height / view.scale;
        view.left = (box.width - field.width * view.scale) / 2;
        field.hasSideRoom = view.left >= SIDE_ROOM;

        // Buttons sit on the ground, unless there is room for them beside the field
        const ground = (field.hasSideRoom ? THIN_GROUND : CONTROLS_HEIGHT) / view.scale;
        field.groundY = Math.min(field.height - ground, MAX_GROUND_Y);
        field.playerY = field.groundY - PLAYER_ABOVE_GROUND;
        field.formationY = hudBottom / view.scale + FORMATION_BELOW_HUD;

        // On a phone held sideways things have less far to fall, so they fall more slowly
        field.pace = clamp((field.playerY - field.formationY) / FULL_DROP, SLOWEST_PACE, 1);

        tiles.clear();
        createStars();
        paintSky();
    }

    function simplify() {
        // Fewer, bigger pixels for slow devices. Takes effect at the next resize.
        if (view.isSimple) return false;
        view.isSimple = true;
        return true;
    }

    const toFieldX = (clientX) => (clientX - view.left) / view.scale;
    const toFieldDistance = (pixels) => pixels / view.scale;
    const getSize = (picture, zoom = 1) => ({
        width: picture.width * PICTURE_SIZE * zoom,
        height: picture.height * PICTURE_SIZE * zoom
    });

    function useFieldUnits() {
        const zoom = view.scale * view.ratio;
        const shakeX = (Math.random() - 0.5) * effects.shake;
        const shakeY = (Math.random() - 0.5) * effects.shake;
        view.offsetX = (view.left + shakeX * view.scale) * view.ratio;
        view.offsetY = shakeY * zoom;
        context.setTransform(zoom, 0, 0, zoom, view.offsetX, view.offsetY);
    }

    // ====================================
    // Sky & Ground
    // ====================================

    function setSector(index) {
        const next = GAME_RULES.sectors[index % GAME_RULES.sectors.length];
        if (next === sector) return;

        sector = next;
        if (view.width > 0) paintSky();
    }

    function createStars() {
        stars.length = 0;
        const width = view.width / view.scale;
        for (let i = 0; i < STAR_COUNT; i++) {
            const depth = 1 + (i % 3);
            stars.push({
                x: Math.random() * width - view.left / view.scale,
                y: Math.random() * field.height,
                size: depth * 0.8,
                speed: depth * 11,
                alpha: 0.25 + depth * 0.2
            });
        }
    }

    function paintSky() {
        // Painted small and scaled up, so clouds and planets get the same chunky pixels as the aliens
        const width = Math.max(1, Math.ceil(view.width / SKY_PIXEL));
        const height = Math.max(1, Math.ceil(view.height / SKY_PIXEL));
        const paint = sky.getContext('2d');
        const random = createRandom(7);
        sky.width = width;
        sky.height = height;

        const backdrop = paint.createLinearGradient(0, 0, 0, height);
        backdrop.addColorStop(0, sector.sky[0]);
        backdrop.addColorStop(1, sector.sky[1]);
        paint.fillStyle = backdrop;
        paint.fillRect(0, 0, width, height);

        for (let i = 0; i < 9; i++) {
            const x = random() * width;
            const y = random() * height;
            const radius = (0.18 + random() * 0.3) * Math.max(width, height * 0.6);
            const cloud = paint.createRadialGradient(x, y, 0, x, y, radius);
            cloud.addColorStop(0, `${sector.clouds[i % 2]}59`);
            cloud.addColorStop(1, `${sector.clouds[i % 2]}00`);
            paint.fillStyle = cloud;
            paint.fillRect(0, 0, width, height);
        }

        paintPlanet(paint, width, height);
    }

    function paintPlanet(paint, width, height) {
        const radius = Math.min(width * 0.17, height * 0.13);
        const x = width * 0.8;
        const y = height * 0.36;

        for (let row = -Math.ceil(radius); row <= radius; row++) {
            const half = Math.sqrt(Math.max(radius * radius - row * row, 0));
            const lit = half * (0.55 + 0.45 * (row / radius));
            paint.fillStyle = `${sector.clouds[1]}b3`;
            paint.fillRect(Math.round(x - half), Math.round(y + row), Math.round(half * 2), 1);
            paint.fillStyle = `${sector.clouds[0]}${row % 5 === 0 ? '4d' : '99'}`;
            paint.fillRect(Math.round(x - half), Math.round(y + row), Math.max(0, Math.round(half + lit * 0.6)), 1);
        }

        paint.strokeStyle = `${sector.neon}66`;
        paint.lineWidth = 1;
        paint.beginPath();
        paint.ellipse(x, y, radius * 1.65, radius * 0.38, -0.32, 0.12 * Math.PI, 0.9 * Math.PI);
        paint.stroke();
    }

    function drawBackdrop(step, warp = 0) {
        context.setTransform(1, 0, 0, 1, 0, 0);
        context.globalAlpha = 1;
        context.imageSmoothingEnabled = false;
        context.drawImage(sky, 0, 0, canvas.width, canvas.height);
        useFieldUnits();

        // Stars stretch into streaks when the ship jumps to the next wave
        const speedUp = isCalm ? 1 : 1 + warp * 26;
        context.fillStyle = '#dfe6ff';
        stars.forEach((star) => {
            star.y += star.speed * speedUp * step;
            if (star.y > field.height) {
                star.y -= field.height + 20;
                star.x = Math.random() * (view.width / view.scale) - view.left / view.scale;
            }
            context.globalAlpha = star.alpha;
            context.fillRect(star.x, star.y, star.size, star.size + (isCalm ? 0 : warp * star.speed * 1.4));
        });
        context.globalAlpha = 1;
        groundScroll = (groundScroll + step * (0.5 + warp * 5)) % 1;
    }

    function drawGround() {
        const left = -view.left / view.scale;
        const right = left + view.width / view.scale;
        const top = field.groundY;
        const depth = field.height - top;

        context.fillStyle = sector.sky[0];
        context.fillRect(left, top, right - left, depth + 20);

        // Lines spread out from a vanishing point to make a floor
        context.strokeStyle = sector.neon;
        context.lineWidth = 1;
        const center = field.width / 2;
        const spread = 1 + depth / 46;
        const reach = Math.ceil((right - left) / 2 / 34) + 1;
        context.globalAlpha = 0.28;
        context.beginPath();
        for (let i = -reach; i <= reach; i++) {
            context.moveTo(center + i * 34, top);
            context.lineTo(center + i * 34 * spread, top + depth);
        }
        context.stroke();
        for (let i = 0; i < 5; i++) {
            const distance = ((i + groundScroll) / 5) ** 2;
            context.globalAlpha = 0.12 + distance * 0.4;
            context.fillStyle = sector.neon;
            context.fillRect(left, top + distance * depth, right - left, 1.4);
        }

        for (let i = 0; i < 6; i++) {
            context.globalAlpha = 0.05 + i * 0.025;
            context.fillRect(left, top - 12 + i * 2, right - left, 2);
        }
        context.globalAlpha = 1;
        context.fillRect(left, top - 1, right - left, 2.4);
    }

    function drawSides() {
        if (view.left < 1) return;

        const margin = view.left / view.scale;
        context.fillStyle = 'rgba(4, 4, 18, 0.62)';
        context.fillRect(-margin - 10, 0, margin + 10, field.height);
        context.fillRect(field.width, 0, margin + 10, field.height);
        context.fillStyle = sector.neon;
        context.globalAlpha = 0.55;
        context.fillRect(-2, 0, 2, field.height);
        context.fillRect(field.width, 0, 2, field.height);
        context.globalAlpha = 1;
    }

    // ====================================
    // Pictures
    // ====================================

    function getTile(picture, frame, zoom, isWhite) {
        const key = `${picture.id}/${frame}/${zoom}/${isWhite}`;
        if (tiles.has(key)) return tiles.get(key);

        const pixel = view.pixel * zoom;
        const margin = view.pixel * GLOW_SIZE;
        const plain = document.createElement('canvas');
        plain.width = picture.width * pixel;
        plain.height = picture.height * pixel;
        const plainPaint = plain.getContext('2d');
        picture.frames[frame].forEach(({ x, y, width, color }) => {
            plainPaint.fillStyle = isWhite ? '#ffffff' : color;
            plainPaint.fillRect(x * pixel, y * pixel, width * pixel, pixel);
        });

        // The glow is baked in once, because blurring every frame would be slow
        const tile = document.createElement('canvas');
        tile.width = plain.width + margin * 2;
        tile.height = plain.height + margin * 2;
        const paint = tile.getContext('2d');
        paint.shadowColor = picture.glow;
        paint.shadowBlur = margin * 0.9;
        paint.drawImage(plain, margin, margin);
        paint.shadowBlur = 0;
        paint.drawImage(plain, margin, margin);

        const entry = { tile, margin, pixel };
        tiles.set(key, entry);
        return entry;
    }

    function drawPicture(picture, x, y, { frame = 0, zoom = 1, isWhite = false, alpha = 1, stretch = 1, look = null, angle = 0 } = {}) {
        const { tile, margin, pixel } = getTile(picture, frame % picture.frames.length, zoom, isWhite);
        const unit = view.scale * view.ratio;
        const width = tile.width * stretch;
        const centerX = Math.round(view.offsetX + x * unit);
        const centerY = Math.round(view.offsetY + y * unit);

        context.globalAlpha = alpha;
        if (angle) {
            context.setTransform(Math.cos(angle), Math.sin(angle), -Math.sin(angle), Math.cos(angle), centerX, centerY);
        } else {
            context.setTransform(1, 0, 0, 1, centerX, centerY);
        }
        const left = -Math.round(width / 2);
        const top = -Math.round(tile.height / 2);
        context.drawImage(tile, left, top, width, tile.height);

        if (look && !isWhite) {
            context.fillStyle = SPACE_ART.INK;
            picture.eyes.forEach((eye) => {
                context.fillRect(left + margin + (eye.x + look.x) * pixel, top + margin + (eye.y + look.y) * pixel, eye.w * pixel, eye.h * pixel);
            });
        }
        context.globalAlpha = 1;
        context.setTransform(unit, 0, 0, unit, view.offsetX, view.offsetY);
    }

    function drawShip(id, x, y, options = {}) {
        const isPhoto = id === 'classic' && classicShip.complete && classicShip.naturalWidth > 0;
        if (!isPhoto) {
            drawPicture(SPACE_ART.ships[id] || SPACE_ART.ships.rocket, x, y, options);
            return;
        }

        // The original picture has wide empty margins
        const size = 66;
        const width = size * (options.stretch || 1);
        context.globalAlpha = options.alpha === undefined ? 1 : options.alpha;
        context.imageSmoothingEnabled = true;
        context.drawImage(classicShip, x - width / 2, y - size / 2, width, size);
        context.imageSmoothingEnabled = false;
        context.globalAlpha = 1;
    }

    function drawFlame(x, y, color, power) {
        const length = 8 + power * 7 + Math.random() * 5;
        context.fillStyle = color;
        context.globalAlpha = 0.85;
        context.fillRect(x - 3, y, 6, length * 0.6);
        context.fillRect(x - 2, y, 4, length);
        context.fillStyle = '#ffffff';
        context.fillRect(x - 1, y, 2, length * 0.5);
        context.globalAlpha = 1;
    }

    function drawShieldRing(x, y, strength) {
        context.strokeStyle = '#27e8ff';
        context.lineWidth = 2;
        context.globalAlpha = 0.45 + 0.35 * strength;
        context.beginPath();
        context.arc(x, y, 29, 0, Math.PI * 2);
        context.stroke();
        context.globalAlpha = 0.12;
        context.fillStyle = '#27e8ff';
        context.fill();
        context.globalAlpha = 1;
    }

    function drawBeam(x, y, width, color, strength) {
        const half = width / 2 * strength;
        const flicker = isCalm ? 1 : 0.92 + Math.random() * 0.16;
        [[1.5, 0.16], [1, 0.4], [0.72, 0.65]].forEach(([size, alpha]) => {
            context.globalAlpha = alpha;
            context.fillStyle = color;
            context.fillRect(x - half * size * flicker, -20, half * size * flicker * 2, y + 20);
        });
        context.globalAlpha = 0.95;
        context.fillStyle = '#ffffff';
        context.fillRect(x - half * 0.42, -20, half * 0.84, y + 20);
        context.globalAlpha = 1;
    }

    function drawDangerColumn(x, width, strength, isActive) {
        // A thin outline warns first, then the column fills when it is dangerous
        const layers = isActive
            ? [[1.25, 0.2, '#ff2e5c'], [1, 0.6, '#ff2e5c'], [0.66, 0.7, '#ff9a6b'], [0.3, 0.95, '#ffffff']]
            : [[1, 0.1 + strength * 0.14, '#ff2e5c']];
        layers.forEach(([size, alpha, color]) => {
            context.globalAlpha = alpha;
            context.fillStyle = color;
            context.fillRect(x - width * size / 2, 0, width * size, field.groundY);
        });
        context.globalAlpha = 0.9;
        context.fillStyle = '#ff7a9a';
        context.fillRect(x - width / 2, 0, 1.6, field.groundY);
        context.fillRect(x + width / 2 - 1.6, 0, 1.6, field.groundY);
        context.globalAlpha = 1;
    }

    function drawBar(x, y, width, progress, color) {
        context.fillStyle = 'rgba(7, 8, 26, 0.75)';
        context.fillRect(x - width / 2 - 1, y - 1, width + 2, 5);
        context.fillStyle = color;
        context.fillRect(x - width / 2, y, width * clamp(progress, 0, 1), 3);
    }

    function drawCharge(x, y, progress, color) {
        // A ring that closes in on an alien that is about to shoot
        context.strokeStyle = color;
        context.lineWidth = 2;
        context.globalAlpha = 0.35 + 0.65 * progress;
        context.beginPath();
        context.arc(x, y, 26 - 16 * progress, 0, Math.PI * 2);
        context.stroke();
        context.globalAlpha = 1;
    }

    function drawText(message, x, y, { color = '#ffffff', size = 1, alpha = 1 } = {}) {
        context.textAlign = 'center';
        context.globalAlpha = alpha;
        context.font = `${TEXT_SIZE * size}px ${FONT}`;
        context.fillStyle = '#07081a';
        context.fillText(message, x + PICTURE_SIZE * size, y + PICTURE_SIZE * size);
        context.fillStyle = color;
        context.fillText(message, x, y);
        context.globalAlpha = 1;
    }

    function drawLoadingBar(picture, x, y, zoom, progress) {
        const bar = picture.loadingBar;
        const size = PICTURE_SIZE * zoom;
        context.fillStyle = '#a8ff2e';
        context.fillRect(
            x + (bar.x - picture.width / 2) * size,
            y + (bar.y - picture.height / 2) * size,
            bar.width * size * clamp(progress, 0, 1),
            bar.height * size
        );
    }

    // ====================================
    // Effects
    // ====================================

    function addParticle(particle) {
        if (effects.particles.length >= MAX_PARTICLES) effects.particles.shift();
        effects.particles.push(particle);
    }

    function addBurst(x, y, colors, { count = 10, speed = 150, size = 3, life = 0.45 } = {}) {
        for (let i = 0; i < count; i++) {
            const angle = Math.random() * Math.PI * 2;
            const force = speed * (0.3 + Math.random() * 0.7);
            const duration = life * (0.6 + Math.random() * 0.6);
            addParticle({
                x,
                y,
                vx: Math.cos(angle) * force,
                vy: Math.sin(angle) * force,
                size,
                color: colors[i % colors.length],
                life: duration,
                duration
            });
        }
    }

    function shatter(picture, x, y, zoom = 1, pieces = 24) {
        // Break the picture into its own pixels
        const size = PICTURE_SIZE * zoom;
        for (let i = 0; i < pieces; i++) {
            const strip = picture.frames[0][Math.floor(Math.random() * picture.frames[0].length)];
            const offsetX = (strip.x + Math.random() * strip.width - picture.width / 2) * size;
            const offsetY = (strip.y - picture.height / 2) * size;
            const duration = 0.35 + Math.random() * 0.4;
            addParticle({
                x: x + offsetX,
                y: y + offsetY,
                vx: offsetX * 7 + (Math.random() - 0.5) * 90,
                vy: offsetY * 7 + (Math.random() - 0.5) * 90 - 30,
                size: size * 1.5,
                color: strip.color,
                life: duration,
                duration
            });
        }
    }

    // Texts drift upwards, but never over the score
    function addText(message, x, y, { color = '#ffffff', size = 1, life = 0.8 } = {}) {
        const margin = message.length * TEXT_SIZE * size * 0.45;
        effects.texts.push({
            message,
            x: clamp(x, margin, field.width - margin),
            y: Math.max(y, field.formationY + TEXT_RISE * life),
            color,
            size,
            life,
            duration: life
        });
        if (effects.texts.length > 14) effects.texts.shift();
    }

    function addRing(x, y, color, radius, life = 0.35) {
        effects.rings.push({ x, y, color, radius, life, duration: life });
    }

    function addZap(from, to, color) {
        const points = [from];
        for (let i = 1; i < 5; i++) {
            points.push({
                x: from.x + (to.x - from.x) * i / 5 + (Math.random() - 0.5) * 16,
                y: from.y + (to.y - from.y) * i / 5 + (Math.random() - 0.5) * 16
            });
        }
        effects.zaps.push({ points: [...points, to], color, life: 0.14, duration: 0.14 });
    }

    function addShipGhost(shipId, x, y) {
        effects.ghosts.push({ shipId, x, y, life: 0.24, duration: 0.24 });
    }

    function addGhost(picture, x, y, zoom) {
        effects.ghosts.push({ picture, x, y, zoom, life: 0.5, duration: 0.5 });
    }

    function shake(power) {
        if (!isCalm) effects.shake = Math.max(effects.shake, power);
    }

    function flash(color, strength = 0.35) {
        effects.flash = { color, strength: isCalm ? strength * 0.5 : strength, life: 0.4, duration: 0.4 };
    }

    function clearEffects() {
        Object.assign(effects, { particles: [], texts: [], rings: [], zaps: [], ghosts: [], shake: 0, flash: null });
    }

    function updateEffects(step) {
        effects.shake = Math.max(0, effects.shake - effects.shake * SHAKE_FADE * step - step);

        effects.particles.forEach((particle) => {
            particle.x += particle.vx * step;
            particle.y += particle.vy * step;
            particle.vx *= 1 - 2.4 * step;
            particle.vy *= 1 - 2.4 * step;
        });
        effects.texts.forEach((text) => {
            text.y -= TEXT_RISE * step;
        });

        ['particles', 'texts', 'rings', 'zaps', 'ghosts'].forEach((kind) => {
            effects[kind].forEach((effect) => {
                effect.life -= step;
            });
            effects[kind] = effects[kind].filter(effect => effect.life > 0);
        });
        if (effects.flash && (effects.flash.life -= step) <= 0) effects.flash = null;
    }

    function drawGhosts() {
        effects.ghosts.forEach((ghost) => {
            const alpha = ghost.life / ghost.duration * 0.5;
            if (ghost.picture) drawPicture(ghost.picture, ghost.x, ghost.y, { zoom: ghost.zoom, alpha });
            else drawShip(ghost.shipId, ghost.x, ghost.y, { alpha });
        });
    }

    function drawEffects() {
        effects.rings.forEach((ring) => {
            const progress = 1 - ring.life / ring.duration;
            context.strokeStyle = ring.color;
            context.lineWidth = 5 * (1 - progress) + 1;
            context.globalAlpha = 1 - progress;
            context.beginPath();
            context.arc(ring.x, ring.y, ring.radius * (0.25 + 0.75 * progress), 0, Math.PI * 2);
            context.stroke();
        });

        effects.zaps.forEach((zap) => {
            context.globalAlpha = zap.life / zap.duration;
            [[zap.color, 4], ['#ffffff', 1.6]].forEach(([color, width]) => {
                context.strokeStyle = color;
                context.lineWidth = width;
                context.beginPath();
                zap.points.forEach((point, i) => context[i ? 'lineTo' : 'moveTo'](point.x, point.y));
                context.stroke();
            });
        });

        effects.particles.forEach((particle) => {
            context.globalAlpha = Math.min(1, particle.life / particle.duration * 1.6);
            context.fillStyle = particle.color;
            context.fillRect(particle.x - particle.size / 2, particle.y - particle.size / 2, particle.size, particle.size);
        });

        effects.texts.forEach((text) => {
            drawText(text.message, text.x, text.y, { color: text.color, size: text.size, alpha: Math.min(1, text.life / text.duration * 2.5) });
        });
        context.globalAlpha = 1;
    }

    function drawFlash() {
        if (!effects.flash) return;

        // Colour at the edges only, so nobody gets a full-screen strobe
        const { color, strength, life, duration } = effects.flash;
        const height = field.height;
        const glow = context.createRadialGradient(field.width / 2, height / 2, height * 0.25, field.width / 2, height / 2, height * 0.72);
        glow.addColorStop(0, 'rgba(0, 0, 0, 0)');
        glow.addColorStop(1, color);
        context.globalAlpha = strength * life / duration;
        context.fillStyle = glow;
        context.fillRect(0, 0, field.width, height);
        context.globalAlpha = 1;
    }

    return {
        view,
        field,
        resize,
        simplify,
        toFieldX,
        toFieldDistance,
        getSize,
        setSector,
        drawBackdrop,
        drawGround,
        drawSides,
        drawPicture,
        drawShip,
        drawFlame,
        drawShieldRing,
        drawBeam,
        drawDangerColumn,
        drawBar,
        drawCharge,
        drawText,
        drawLoadingBar,
        drawGhosts,
        drawEffects,
        drawFlash,
        addBurst,
        shatter,
        addText,
        addRing,
        addZap,
        addShipGhost,
        addGhost,
        shake,
        flash,
        clearEffects,
        updateEffects
    };
};
