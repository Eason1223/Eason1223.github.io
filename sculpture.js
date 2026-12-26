(() => {
  const canvas = document.querySelector('#sculpture');
  const context = canvas.getContext('2d');
  if (!context) return;

  // Trace a family of closed curves around a twisted, elliptical tube.
  const { sin, cos, PI } = Math;
  const curves = [];
  const ringCount = canvas.clientWidth < 350 ? 44 : 64;
  for (let ring = 0; ring < ringCount; ring++) {
    const phase = 2 * PI * ring / ringCount;
    const major = 1.44 * cos(phase);
    const minor = 0.58 * sin(phase);
    const points = [];
    for (let step = 0; step < 240; step++) {
      const angle = 2 * PI * step / 240;
      const radius = 2 + major * cos(angle) - minor * sin(angle) + 0.24 * sin(3 * angle);
      const height = major * sin(angle) + minor * cos(angle) + 0.65 * sin(2 * angle);
      points.push({ x: radius * cos(angle), y: radius * sin(angle), z: height });
    }
    curves.push(points);
  }

  function draw(pitch, roll) {
    const path = new Path2D();
    const sinPitch = sin(pitch);
    const cosPitch = cos(pitch);
    const sinRoll = sin(roll);
    const cosRoll = cos(roll);
    for (const curve of curves) {
      for (const point of curve) {
        const x = point.x * cosRoll - point.z * sinRoll;
        const depth = point.x * sinRoll + point.z * cosRoll;
        const y = point.y * cosPitch - depth * sinPitch;
        if (point === curve[0]) path.moveTo(x, y);
        else path.lineTo(x, y);
      }
      path.closePath();
    }
    context.clearRect(0, 0, canvas.width, canvas.height);
    context.save();
    // Leave room around the projection for the full range of pointer movement.
    context.scale(canvas.width / 1040, canvas.height / 800);
    context.translate(540, 439);
    context.rotate(0.2);
    context.scale(128, 128);
    context.lineWidth = 0.013 * 64 / ringCount;
    context.strokeStyle = '#151515';
    context.stroke(path);
    context.restore();
  }

  const intro = document.querySelector('.intro');
  const motion = matchMedia('(prefers-reduced-motion: no-preference) and (hover: hover)');
  let x = 0;
  let y = 0;
  let targetX = 0;
  let targetY = 0;
  let frame = 0;

  function render() {
    x += (targetX - x) * 0.105;
    y += (targetY - y) * 0.105;
    draw(0.44 + y, -0.22 + x);
    const moving = Math.abs(x - targetX) + Math.abs(y - targetY) > 0.001;
    frame = moving ? requestAnimationFrame(render) : 0;
  }

  function tilt(horizontal, vertical) {
    if (!motion.matches) return;
    targetX = horizontal;
    targetY = vertical;
    if (!frame) frame = requestAnimationFrame(render);
  }

  intro.addEventListener('pointermove', event => {
    const bounds = intro.getBoundingClientRect();
    tilt((event.clientX - bounds.left) / bounds.width * 0.44 - 0.22,
         (event.clientY - bounds.top) / bounds.height * 0.4 - 0.2);
  });
  intro.addEventListener('pointerleave', () => tilt(0, 0));
  const resize = new ResizeObserver(() => {
    const width = Math.round(canvas.clientWidth * Math.min(devicePixelRatio, 2));
    canvas.width = width;
    canvas.height = Math.round(width * 800 / 1040);
    draw(0.44 + y, -0.22 + x);
  });
  resize.observe(canvas);
})();
