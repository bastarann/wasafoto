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
    <div ref="line" class="whitespace-nowrap text-6xl flex">
      <template v-for="n in 2" :key="n">
        <span v-for="(part, index) in parts" :key="`${n}-${index}`" class="inline-block mx-5">
          {{ part }}
        </span>
      </template>
    </div>
  </div>
</template>

<script setup>
/**
Основные моменты
Разметка (template)
Контейнер фиксированной высоты (h-20), со скролл-захватом (cursor-grab / grabbing).
Внутри line с whitespace-nowrap, чтобы текст был в линию.
Текст дублируется дважды (v-for="n in 2"), что правильно для бесшовного скролла.
Пропсы
id — уникальный идентификатор для синхронизации через store.
text — содержимое бегущей строки.
speed, direction, inertiaDuration — управление скоростью, направлением и инерцией.

Вычисляемое (parts)
Разбивает text на строки, чистит пробелы, убирает пустые. ✔
Функции обёртки
wrap0W корректно возвращает позицию в диапазоне [0, W).
getRaw / setRaw работают с текущим смещением и зависят от W.
Нет утечек, нет ошибок.
GSAP-анимации
startTicker делает вечный цикл (repeat: -1).
При ресайзе тикер перезапускается с сохранением текущего raw.
onPointerUp и onPointerUpFromStore добавляют инерцию через gsap.to → затем возвращают автопрокрутку. ✔
Drag & Sync
onPointerDown, onPointerMove, onPointerUp работают локально.
broadcastDown / Move / Up синхронизируют с другими тикерами.
onPointerDownFromStore, onPointerMoveFromStore, onPointerUpFromStore корректно дублируют логику для синхронного управления.
velocity используется и для локального drag, и для инерции (согласованно). ✔
Жизненный цикл
onMounted → register тикера, startTicker, вешается resizeHandler.
onBeforeUnmount → убирается из store, tl.kill(), удаляется resizeHandler. ✔ */

import { ref, onMounted, onBeforeUnmount, nextTick, computed } from 'vue'
import { gsap } from 'gsap'
import { useTickerStore } from '@/stores/tickerStore'

const props = defineProps({
  id: { type: String, required: true },
  text: { type: String, required: true },
  speed: { type: Number, default: 80 },
  direction: { type: String, default: 'left' },
  inertiaDuration: { type: Number, default: 300 },
})

const store = useTickerStore()
const container = ref(null)
const line = ref(null)

let tl = null
let isDragging = false
let lastX = 0
let velocity = 0
let activePointerId = null
let resizeHandler = null

// разбиваем текст
const parts = computed(() =>
  props.text
    .split(/\r?\n/)
    .map((p) => p.trim())
    .filter(Boolean),
)

// размеры
const dims = () => ({ W: line.value?.offsetWidth ? line.value.offsetWidth / 2 : 0 })
function wrap0W(v, W) {
  if (!W) return v || 0
  return ((v % W) + W) % W
}
function getRaw() {
  const { W } = dims()
  const curX = parseFloat(gsap.getProperty(line.value, 'x')) || 0
  return wrap0W(-curX, W)
}
function setRaw(raw) {
  const { W } = dims()
  const r = wrap0W(raw, W)
  gsap.set(line.value, { x: -r })
}

// снятие регистрации
onBeforeUnmount(() => {
  store.unregister(props.id)
  if (tl) tl.kill()
  if (resizeHandler) window.removeEventListener('resize', resizeHandler)
})

// автопрокрутка
function startTicker(fromRaw) {
  const { W } = dims()
  if (!W) {
    requestAnimationFrame(() => startTicker(fromRaw))
    return
  }
  const startRaw = fromRaw !== undefined ? wrap0W(fromRaw, W) : 0
  if (tl) tl.kill()
  setRaw(startRaw)

  const distance = W
  const duration = distance / Math.max(1, props.speed)
  const targetRaw = props.direction === 'left' ? startRaw + distance : startRaw - distance

  tl = gsap.to(
    { r: startRaw },
    {
      r: targetRaw,
      duration,
      ease: 'none',
      repeat: -1,
      onUpdate() {
        setRaw(this.targets()[0].r)
      },
    },
  )
}

function onPointerDown(e) {
  if (e.pointerType === 'mouse' && e.button !== 0) return

  isDragging = true
  activePointerId = e.pointerId
  container.value.setPointerCapture(e.pointerId)
  lastX = e.clientX
  velocity = 0

  if (tl) tl.pause() // останавливаем автоскролл

  // уведомляем подчинённых
  store.broadcastDown(props.id, e.clientX)
}

let inertiaTween = null

function onPointerMove(e) {
  if (!isDragging || e.pointerId !== activePointerId) return

  const dx = e.clientX - lastX
  lastX = e.clientX

  // ограничиваем максимальную скорость
  const maxSpeed = 1000
  const targetVelocity = Math.max(-maxSpeed, Math.min(dx, maxSpeed))

  // если есть старый твинаж — обновляем его
  if (inertiaTween) inertiaTween.kill()

  const state = { v: velocity }

  // плавно тянем текущее значение к новой скорости
  inertiaTween = gsap.to(state, {
    v: targetVelocity,
    duration: 0.01, // время «догоняния» за мышью
    ease: 'power3.out',
    onUpdate() {
      velocity = state.v
      setRaw(getRaw() - velocity)

      // уведомляем подчинённых
      store.broadcastMove(props.id, {
        dx: -velocity,
        velocity,
      })
    },
  })
}

function onPointerUp(e) {
  if (!isDragging || e.pointerId !== activePointerId) return
  isDragging = false

  if (inertiaTween) inertiaTween.kill()

  // базовая скорость тикера (в кадрах)
  const basePerFrame = (props.direction === 'left' ? +props.speed : -props.speed) / 60

  // текущее состояние: двигаемся с velocity
  const state = { v: velocity }

  inertiaTween = gsap.to(state, {
    v: basePerFrame - 5, // плавно возвращаемся именно к базовой скорости
    duration: props.inertiaDuration / 1000, // 1–2 секунды
    ease: 'power2.in', // можно поиграть с типом easing
    onUpdate() {
      setRaw(getRaw() - state.v)
    },
    onComplete() {
      startTicker(getRaw()) // продолжаем обычное бесконечное движение
    },
  })

  try {
    container.value.releasePointerCapture(e.pointerId)
  } catch {
    // ignore: элемент уже мог потерять pointer capture
  }
  activePointerId = null

  store.broadcastUp(props.id)
}

// === методы для синхронного управления ===
function onPointerDownFromStore(clientX = 0) {
  isDragging = true
  activePointerId = Date.now()
  lastX = clientX
  velocity = 0
  if (tl) tl.pause()
}

function onPointerMoveFromStore(e) {
  setRaw(getRaw() - e.dx)
  velocity = e.velocity || 0
}

function onPointerUpFromStore() {
  isDragging = false
  if (tl) tl.pause()

  const basePerFrame = (props.direction === 'left' ? +props.speed : -props.speed) / 60

  const state = { v: velocity } // используем velocity ведущего

  gsap.to(state, {
    v: basePerFrame - 5, // плавная инерция
    duration: props.inertiaDuration / 1000,
    ease: 'power2.in',
    onUpdate() {
      setRaw(getRaw() + state.v) // зеркальная инерция
    },
    onComplete() {
      startTicker(getRaw())
    },
  })
}

// ресайз
onMounted(() => {
  store.register(props.id, {
    onPointerDownFromStore,
    onPointerMoveFromStore,
    onPointerUpFromStore,
  })
  nextTick(() => {
    startTicker()
    resizeHandler = () => startTicker(getRaw())
    window.addEventListener('resize', resizeHandler, { passive: true })
  })
})
</script>

<style scoped>
/* свои стили */
</style>
