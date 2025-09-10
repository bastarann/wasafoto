<template>
  <div
    ref="container"
    class="overflow-hidden relative w-full h-12 flex items-center select-none cursor-default"
    @pointerdown="onPointerDown"
    @pointermove="onPointerMove"
    @pointerup="onPointerUp"
    @pointercancel="onPointerUp"
    @lostpointercapture="onPointerUp"
    @contextmenu.prevent
  >
    <div ref="line" class="whitespace-nowrap text-5xl flex">
      <span class="block">{{ text }}</span>
      <!-- дубликат -->
      <span class="block">{{ text }}</span>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, onBeforeUnmount, nextTick } from "vue";
import { gsap } from "gsap";

const props = defineProps({
  text: { type: String, required: true },
  speed: { type: Number, default: 80 },          // px/сек
  direction: { type: String, default: "left" },  // "left" | "right"
  inertiaDuration: { type: Number, default: 300 } // мс
});

const container = ref(null);
const line = ref(null);

let tl = null;
let isDragging = false;
let lastX = 0;
let velocity = 0;
let activePointerId = null;
let resizeHandler = null;

const dims = () => ({
  W: line.value?.offsetWidth / 2 || 0, // одна копия текста
  CW: container.value?.clientWidth || 0,
});

function wrapX(x, W) {
  return ((x % W) + W) % W - W;
}

function startTicker(fromX) {
  const { W } = dims();
  if (!W) { requestAnimationFrame(() => startTicker(fromX)); return; }

  const initial = fromX !== undefined ? fromX : (props.direction === "left" ? 0 : -W);
  if (tl) tl.kill();
  gsap.set(line.value, { x: initial });

  const distance = W;
  const duration = distance / Math.max(1, props.speed);

  tl = gsap.to(line.value, {
    x: props.direction === "left" ? initial - distance : initial + distance,
    duration,
    ease: "none",
    repeat: -1,
    modifiers: {
      x: gsap.utils.unitize((xStr) => {
        const val = parseFloat(xStr) || 0;
        const { W } = dims();
        return wrapX(val, W);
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
}

function onPointerMove(e) {
  if (!isDragging || e.pointerId !== activePointerId) return;
  const dx = e.clientX - lastX;
  lastX = e.clientX;
  velocity = dx;

  const { W } = dims();
  const cur = parseFloat(gsap.getProperty(line.value, "x")) || 0;
  gsap.set(line.value, { x: wrapX(cur + dx, W) });
}

function onPointerUp(e) {
  if (!isDragging || e.pointerId !== activePointerId) return;
  isDragging = false;

  const { W } = dims();
  const cur = parseFloat(gsap.getProperty(line.value, "x")) || 0;
  const targetSpeed = props.direction === "left" ? -props.speed / 60 : props.speed / 60;

  gsap.to({ velocity }, {
    velocity: targetSpeed,
    duration: props.inertiaDuration / 1000,
    ease: "power2.out",
    onUpdate() {
      const v = this.targets()[0].velocity;
      const curX = parseFloat(gsap.getProperty(line.value, "x")) || 0;
      gsap.set(line.value, { x: wrapX(curX + v, W) });
    },
    onComplete() {
      const finalX = parseFloat(gsap.getProperty(line.value, "x")) || 0;
      startTicker(finalX);
    }
  });

  try { container.value.releasePointerCapture(e.pointerId); } catch {}
  activePointerId = null;
}

onMounted(() => {
  nextTick(() => {
    startTicker();
    resizeHandler = () => {
      const { W } = dims();
      const cur = parseFloat(gsap.getProperty(line.value, "x")) || 0;
      startTicker(wrapX(cur, W));
    };
    window.addEventListener("resize", resizeHandler, { passive: true });
  });
});

onBeforeUnmount(() => {
  if (tl) tl.kill();
  if (resizeHandler) window.removeEventListener("resize", resizeHandler);
});
</script>
