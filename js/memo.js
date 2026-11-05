/* 문제 카드 위에 덧그리는 메모. 좌표는 카드 크기 비율로 저장해 화면 크기가 바뀌어도 유지된다. */
(function (root) {
  'use strict';

  const PEN_WIDTH = 2.4;
  const ERASER_WIDTH = 22;
  const sessionStrokes = new Map();

  function cssVar(name, fallback) {
    const v = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
    return v || fallback;
  }

  function attach(host, puzzleId) {
    const canvas = document.createElement('canvas');
    canvas.className = 'memo-canvas';
    canvas.setAttribute('aria-hidden', 'true');
    host.appendChild(canvas);
    const ctx = canvas.getContext('2d');
    const strokes = sessionStrokes.get(puzzleId) || [];
    sessionStrokes.set(puzzleId, strokes);

    let tool = 'pen';
    let active = null;
    let enabled = false;

    function resize() {
      const ratio = root.devicePixelRatio || 1;
      const { width, height } = host.getBoundingClientRect();
      canvas.width = Math.max(1, Math.round(width * ratio));
      canvas.height = Math.max(1, Math.round(height * ratio));
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      redraw();
    }

    function drawStroke(s) {
      const { width, height } = host.getBoundingClientRect();
      if (s.points.length === 0) return;
      ctx.save();
      ctx.globalCompositeOperation = s.tool === 'eraser' ? 'destination-out' : 'source-over';
      ctx.strokeStyle = cssVar('--memo-ink', '#2d4c8a');
      ctx.lineWidth = s.tool === 'eraser' ? ERASER_WIDTH : PEN_WIDTH;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      s.points.forEach(([x, y], i) => {
        const px = x * width;
        const py = y * height;
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      });
      if (s.points.length === 1) ctx.lineTo(s.points[0][0] * width + 0.1, s.points[0][1] * height);
      ctx.stroke();
      ctx.restore();
    }

    function redraw() {
      const { width, height } = host.getBoundingClientRect();
      ctx.clearRect(0, 0, width, height);
      strokes.forEach(drawStroke);
    }

    function pointOf(ev) {
      const r = host.getBoundingClientRect();
      return [(ev.clientX - r.left) / r.width, (ev.clientY - r.top) / r.height];
    }

    function onDown(ev) {
      if (!enabled) return;
      ev.preventDefault();
      canvas.setPointerCapture(ev.pointerId);
      active = { tool, points: [pointOf(ev)] };
      strokes.push(active);
      redraw();
    }

    function onMove(ev) {
      if (!enabled || !active) return;
      active.points.push(pointOf(ev));
      redraw();
    }

    function onUp() {
      active = null;
    }

    canvas.addEventListener('pointerdown', onDown);
    canvas.addEventListener('pointermove', onMove);
    canvas.addEventListener('pointerup', onUp);
    canvas.addEventListener('pointercancel', onUp);
    const observer = new ResizeObserver(resize);
    observer.observe(host);
    resize();

    return {
      setEnabled(on) {
        enabled = on;
        canvas.classList.toggle('is-on', on);
      },
      setTool(next) { tool = next; },
      clear() {
        strokes.length = 0;
        redraw();
      },
      destroy() {
        observer.disconnect();
        canvas.remove();
      },
    };
  }

  root.RiddleMemo = { attach };
})(window);
