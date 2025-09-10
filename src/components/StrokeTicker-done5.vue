<template>
  <div
    ref="container"
    class="overflow-hidden relative w-full h-20 flex items-center select-none cursor-grab active:cursor-grabbing"
    @pointerdown="onPointerDown"
    @pointermove="onPointerMove"
    @pointerup="onPointerUp"
    @pointercancel="onPointerUp"
    @lostpointercapture="onPointerUp"
    @contextmenu.prevent
  >
    <!-- две копии контента для бесшовной ленты -->
    <div ref="line" class="whitespace-nowrap text-6xl flex">
      <template v-for="n in 2" :key="n">
        <span
          v-for="(part, index) in parts"
          :key="`${n}-${index}`"
          class="inline-block mx-5"
        >
          {{ part }}
        </span>
      </template>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, onBeforeUnmount, nextTick, computed } from "vue";
import { gsap } from "gsap";

const props = defineProps({
  text: { type: String, required: true },
  speed: { type: Number, default: 80 },           // px/сек
  direction: { type: String, default: "left" },   // "left" | "right"
  inertiaDuration: { type: Number, default: 300 }, // мс
});

const container = ref(null);
const line = ref(null);

let tl = null;
let isDragging = false;
let lastX = 0;
let velocity = 0;
let activePointerId = null;
let resizeHandler = null;

// разбиваем текст по переносу строки
const parts = computed(() =>
  props.text.split(/\r?\n/).map(p => p.trim()).filter(Boolean)
);

// === утилиты размеров и обёртки ===
// W — ширина одной копии (в line отрисованы 2 копии подряд)
const dims = () => ({
  W: line.value?.offsetWidth ? line.value.offsetWidth / 2 : 0,
});

// wrap в диапазон [0, W)
function wrap0W(v, W) {
  if (!W) return v || 0;
  return ((v % W) + W) % W;
}

// Мы храним позицию визуально как x в диапазоне [-W, 0] (смещение влево).
// "Сырой" координате raw в [0, W) соответствует x = -raw.
// Помощники для консистентности:
function getRaw() {
  const { W } = dims();
  const curX = parseFloat(gsap.getProperty(line.value, "x")) || 0; // [-W, 0]
  // raw = -x, затем нормализуем в [0, W)
  return wrap0W(-curX, W);
}

function setRaw(raw) {
  const { W } = dims();
  const r = wrap0W(raw, W);
  // визуальный x = -raw
  gsap.set(line.value, { x: -r });
}

function startTicker(fromRaw) {
  const { W } = dims();
  if (!W) { requestAnimationFrame(() => startTicker(fromRaw)); return; }

  const startRaw = fromRaw !== undefined ? wrap0W(fromRaw, W) : 0;

  if (tl) tl.kill();
  setRaw(startRaw);

  const distance = W;
  const duration = distance / Math.max(1, props.speed);

  // Направление: "влево" = raw растёт (x убывает), "вправо" = raw убывает (x растёт)
  const targetRaw = props.direction === "left" ? startRaw + distance : startRaw - distance;

  tl = gsap.to({ r: startRaw }, {
    r: targetRaw,
    duration,
    ease: "none",
    repeat: -1,
    onUpdate() {
      const { r } = this.targets()[0];
      setRaw(r);
    }
  });
}

// === жесты ===
function onPointerDown(e) {
  if (e.pointerType === "mouse" && e.button !== 0) return; // только ЛКМ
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

  const raw = getRaw();
  // dx > 0 (курсор вправо) — визуально x увеличивается => raw уменьшается
  setRaw(raw - dx);
}

function onPointerUp(e) {
  if (!isDragging || e.pointerId !== activePointerId) return;
  isDragging = false;

  const targetPerFrame = (props.direction === "left" ? +props.speed : -props.speed) / 60;

  // Инерция: от текущей мгновенной скорости (px/frame) к целевой скорости автоскролла
  const state = { v: velocity };
  gsap.to(state, {
    v: targetPerFrame,
    duration: props.inertiaDuration / 1000,
    ease: "power2.out",
    onUpdate() {
      const raw = getRaw();
      setRaw(raw - state.v); // см. знак в onPointerMove
    },
    onComplete() {
      // продолжаем бесконечную прокрутку с текущей точки
      startTicker(getRaw());
    }
  });

  try { container.value.releasePointerCapture(e.pointerId); } catch {}
  activePointerId = null;
}

// === жизненный цикл ===
onMounted(() => {
  nextTick(() => {
    startTicker();
    resizeHandler = () => {
      // сохранить текущую видимую позицию при ресайзе
      startTicker(getRaw());
    };
    window.addEventListener("resize", resizeHandler, { passive: true });
  });
});

onBeforeUnmount(() => {
  if (tl) tl.kill();
  if (resizeHandler) window.removeEventListener("resize", resizeHandler);
});
</script>

<style scoped>
/* свои стили при необходимости */
</style>
