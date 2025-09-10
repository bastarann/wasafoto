<template>
  <div
    ref="container"
    class="overflow-hidden relative w-full h-12 bg-black text-white flex items-center select-none cursor-default"
    @pointerdown="onPointerDown"
    @pointermove="onPointerMove"
    @pointerup="onPointerUp"
    @pointercancel="onPointerUp"
    @lostpointercapture="onPointerUp"
    @contextmenu.prevent
  >
    <div ref="line" class="whitespace-nowrap text-2xl font-bold">
      <span>{{ text }} • </span><span>{{ text }} • </span>
      <span>{{ text }} • </span><span>{{ text }} • </span>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, onBeforeUnmount, nextTick } from "vue";
import { gsap } from "gsap";

const props = defineProps({
  text: { type: String, required: true },
  speed: { type: Number, default: 80 },
  direction: { type: String, default: "left" },
  inertiaFactor: { type: Number, default: 0.65 } // ускоренная инерция
});

const container = ref(null);
const line = ref(null);

let tl = null;
let isDragging = false;
let lastX = 0;
let velocity = 0;
let rafId = null;
let activePointerId = null;
let resizeHandler = null;

const dims = () => ({
  W: line.value?.offsetWidth || 0,
  CW: container.value?.clientWidth || 0,
});

function wrapX(x, W, CW) {
  if (!W || !CW) return x || 0;
  const total = W + CW;
  const m = ((x + W) % total + total) % total;
  return m - W;
}

function startTicker(fromX) {
  const { W, CW } = dims();
  if (!W || !CW) { requestAnimationFrame(() => startTicker(fromX)); return; }

  const initial = fromX !== undefined ? fromX : (props.direction === "left" ? CW - 1 : -W + 1);
  const normX = wrapX(initial, W, CW);

  if (tl) tl.kill();
  gsap.set(line.value, { x: normX });

  const distance = W + CW;
  const duration = distance / Math.max(1, props.speed);

  tl = gsap.to(line.value, {
    x: props.direction === "left" ? normX - distance : normX + distance,
    duration,
    ease: "none",
    repeat: -1,
    modifiers: {
      x: gsap.utils.unitize((xStr) => {
        const val = parseFloat(xStr) || 0;
        const { W, CW } = dims();
        return wrapX(val, W, CW);
      }),
    },
  });
}

function onPointerDown(e) {
  if (e.pointerType === "mouse" && e.button !== 0) return;
  isDragging = true;
  activePointerId = e.pointerId;
  container.value.setPointerCapture(e.pointerId);
  lastX = e.clientX;
  velocity = 0;
  if (tl) tl.pause();
  cancelAnimationFrame(rafId);
}

function onPointerMove(e) {
  if (!isDragging || e.pointerId !== activePointerId) return;
  const dx = e.clientX - lastX;
  lastX = e.clientX;
  velocity = dx;

  const { W, CW } = dims();
  const cur = parseFloat(gsap.getProperty(line.value, "x")) || 0;
  gsap.set(line.value, { x: wrapX(cur + dx, W, CW) });
}

function onPointerUp(e) {
  if (!isDragging || e.pointerId !== activePointerId) return;
  isDragging = false;

  const { W, CW } = dims();

  // инерция + плавное выравнивание к нормальной скорости
  const step = () => {
    const cur = parseFloat(gsap.getProperty(line.value, "x")) || 0;
    gsap.set(line.value, { x: wrapX(cur + velocity, W, CW) });

    // постепенно приближаем velocity к targetSpeed
    const targetSpeed = props.direction === "left" ? -props.speed / 60 : props.speed / 60;
    velocity += (targetSpeed - velocity) * 0.08; // коэффициент сглаживания

    if (Math.abs(velocity - targetSpeed) > 0.1) {
      rafId = requestAnimationFrame(step);
    } else {
      const finalX = parseFloat(gsap.getProperty(line.value, "x")) || 0;
      startTicker(finalX);
    }
  };
  step();

  try { container.value.releasePointerCapture(e.pointerId); } catch {}
  activePointerId = null;
}

onMounted(() => {
  nextTick(() => {
    startTicker();
    resizeHandler = () => {
      const { W, CW } = dims();
      const cur = parseFloat(gsap.getProperty(line.value, "x")) || 0;
      startTicker(wrapX(cur, W, CW));
    };
    window.addEventListener("resize", resizeHandler, { passive: true });
  });
});

onBeforeUnmount(() => {
  if (tl) tl.kill();
  cancelAnimationFrame(rafId);
  if (resizeHandler) window.removeEventListener("resize", resizeHandler);
});
</script>

<style scoped>
/* базовые стили */
</style>
