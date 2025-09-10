<template>
  <div class="gallery">
    <!-- Галерея -->
    <div class="columns-1 sm:columns-2 md:columns-3 lg:columns-4 gap-4">
      <div
        v-for="item in galleryItems"
        :key="item.id"
        class="mb-4 break-inside-avoid cursor-pointer"
        @click="openModal(item)"
      >
        <img
          :src="item.thumbs[thumbSize]"
          :alt="item.id"
          class="w-full rounded-lg shadow-md hover:shadow-xl transition-shadow duration-300"
          loading="lazy"
        />
      </div>
    </div>

    <!-- Модальное окно -->
    <transition name="fade">
      <div
        v-if="modalOpen"
        class="fixed inset-0 bg-black bg-opacity-80 flex items-center justify-center z-50 overflow-hidden"
        @click.self="closeModal"
      >
        <div
          ref="imageWrapper"
          class="relative max-w-[90%] max-h-[90%] flex items-center justify-center touch-none"
        >
          <img
            :src="currentItem.full"
            class="rounded-lg shadow-xl max-w-full max-h-[90vh] object-contain select-none"
            draggable="false"
            :style="{
              transform: `translate(${translateX}px, ${translateY}px) scale(${scale})`,
              cursor: scale > 1 ? 'grab' : 'zoom-in',
              transition: isAnimating ? 'transform 0.3s ease' : 'none'
            }"
          />
          <button
            class="absolute top-2 right-2 text-white text-2xl font-bold"
            @click="closeModal"
          >
            &times;
          </button>
        </div>
      </div>
    </transition>
  </div>
</template>

<script setup>
import { ref, onMounted, watch, nextTick } from 'vue'

const props = defineProps({
  srcBasePath: { type: String, default: '/gallery/src-base.json' },
  galleryFolder: { type: String, default: '01' },
  thumbSize: { type: Number, default: 367 }
})

const galleryItems = ref([])
const modalOpen = ref(false)
const currentItem = ref({})

const scale = ref(1)
const translateX = ref(0)
const translateY = ref(0)
const imageWrapper = ref(null)
const isAnimating = ref(false)

let hammer = null
let lastScale = 1
let lastX = 0
let lastY = 0
let lastTap = 0

async function loadGallery() {
  try {
    const res = await fetch(props.srcBasePath)
    const data = await res.json()
    galleryItems.value = data[props.galleryFolder] || []
  } catch (err) {
    console.error('Ошибка загрузки галереи:', err)
  }
}

function openModal(item) {
  currentItem.value = item
  modalOpen.value = true
  document.body.style.overflow = 'hidden'
  resetTransform()
  nextTick(initGestures)
}

function closeModal() {
  modalOpen.value = false
  currentItem.value = {}
  document.body.style.overflow = ''
  if (hammer) {
    hammer.destroy()
    hammer = null
  }
}

function resetTransform() {
  scale.value = 1
  translateX.value = 0
  translateY.value = 0
  lastScale = 1
  lastX = 0
  lastY = 0
}

watch(modalOpen, (newVal) => {
  if (!newVal) document.body.style.overflow = ''
})

function limitTranslate(x, y) {
  if (!imageWrapper.value) return { x, y }
  const wrapper = imageWrapper.value
  const img = wrapper.querySelector('img')
  if (!img) return { x, y }

  const wrapperRect = wrapper.getBoundingClientRect()
  const imgRect = {
    width: img.naturalWidth * scale.value,
    height: img.naturalHeight * scale.value
  }

  const maxX = Math.max(0, (imgRect.width - wrapperRect.width) / 2)
  const maxY = Math.max(0, (imgRect.height - wrapperRect.height) / 2)

  const limitedX = Math.min(maxX, Math.max(-maxX, x))
  const limitedY = Math.min(maxY, Math.max(-maxY, y))

  return { x: limitedX, y: limitedY }
}

async function initGestures() {
  if (!imageWrapper.value) return
  const Hammer = (await import('hammerjs')).default
  hammer = new Hammer(imageWrapper.value)
  hammer.get('pinch').set({ enable: true })
  hammer.get('pan').set({ direction: Hammer.DIRECTION_ALL })
  // Свайпы удалены, перелистывание отключено

  hammer.on('pinchmove', (e) => {
    scale.value = Math.max(1, Math.min(lastScale * e.scale, 4))
  })
  hammer.on('pinchend', () => { lastScale = scale.value })

  hammer.on('panmove', (e) => {
    if (scale.value > 1) {
      const limited = limitTranslate(lastX + e.deltaX, lastY + e.deltaY)
      translateX.value = limited.x
      translateY.value = limited.y
    }
  })
  hammer.on('panend', () => {
    const limited = limitTranslate(translateX.value, translateY.value)
    if (limited.x !== translateX.value || limited.y !== translateY.value) {
      isAnimating.value = true
      translateX.value = limited.x
      translateY.value = limited.y
      setTimeout(() => { isAnimating.value = false }, 300)
    }
    lastX = translateX.value
    lastY = translateY.value
  })

  hammer.on('tap', () => {
    const now = Date.now()
    if (now - lastTap < 300) {
      scale.value = scale.value === 1 ? 2 : 1
      translateX.value = 0
      translateY.value = 0
    }
    lastTap = now
  })
}

onMounted(() => {
  loadGallery()
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && modalOpen.value) closeModal()
  })
})
</script>

<style scoped>
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.3s ease;
}
.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}
</style>
