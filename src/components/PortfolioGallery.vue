<template>
  <div class="p-4">
    <!-- Галерея -->
    <div class="columns-1 sm:columns-2 md:columns-3 lg:columns-4 gap-4 [column-fill:_balance]">
      <div
        v-for="(photo, index) in displayedPhotos"
        :key="photo.full"
        class="mb-4 break-inside-avoid"
      >
        <img
          :src="photo.thumb"
          :alt="photo.name"
          loading="lazy"
          class="w-full rounded-xl shadow-md transition duration-700 ease-out hover:scale-105 cursor-pointer"
          :class="photo.loaded
            ? 'opacity-100 blur-0 scale-100'
            : 'opacity-50 blur-md scale-95 animate-fade-in'"
          :style="{ animationDelay: !photo.loaded ? index * 100 + 'ms' : '0ms' }"
          @load="photo.loaded = true"
          @click="openModal(photo.full)"
        />
      </div>
    </div>

    <!-- Loader -->
    <div v-if="loading" class="flex justify-center py-8">
      <div class="w-12 h-12 border-4 border-blue-500 border-t-transparent border-r-transparent rounded-full animate-spin"></div>
    </div>

    <!-- IntersectionObserver trigger -->
    <div ref="loadTrigger" class="h-10"></div>

    <!-- Модальное окно -->
    <div
      v-if="modalSrc"
      class="fixed inset-0 bg-black/70 flex justify-center items-center z-50"
      @click.self="closeModal"
    >
      <img
        :src="modalSrc"
        class="max-w-[90%] max-h-[90%] rounded-xl shadow-2xl animate-fade-in"
      />
      <button
        @click="closeModal"
        class="absolute top-4 right-4 text-white text-3xl font-bold"
      >&times;</button>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted } from "vue";

// Props
const props = defineProps({
  galleryBase: { type: String, required: true }, // например /gallery/01
  photosPerPage: { type: Number, default: 20 },
  ext: { type: String, default: ".jpg" }, // расширение файлов
});

const displayedPhotos = ref([]);
const allPhotos = ref([]);
const page = ref(0);
const loading = ref(false);
const modalSrc = ref(null);
const loadTrigger = ref(null);

// Загружаем список файлов из index.json внутри папки
async function fetchPhotoList() {
  const res = await fetch(`${props.galleryBase}/index.json`);
  const data = await res.json(); // массив имен файлов без расширений

  allPhotos.value = data.map((fileName) => {
    const fileWithExt = fileName + props.ext;
    return {
      name: fileWithExt,
      thumb: `${props.galleryBase}/thumb/${fileWithExt}`,
      full: `${props.galleryBase}/${fileWithExt}`,
      loaded: false,
    };
  });
}

// Подгрузка фото по страницам
function fetchPhotos() {
  if (loading.value) return;
  loading.value = true;

  const start = page.value * props.photosPerPage;
  const end = start + props.photosPerPage;
  const nextBatch = allPhotos.value.slice(start, end);

  displayedPhotos.value.push(...nextBatch);
  page.value++;
  loading.value = false;
}

// Модальное окно
function openModal(src) { modalSrc.value = src; }
function closeModal() { modalSrc.value = null; }

// IntersectionObserver для lazy-loading
let observer;
onMounted(async () => {
  await fetchPhotoList();
  fetchPhotos();

  observer = new IntersectionObserver(
    (entries) => { if (entries[0].isIntersecting) fetchPhotos(); },
    { threshold: 1.0 }
  );
  if (loadTrigger.value) observer.observe(loadTrigger.value);
});

onUnmounted(() => {
  if (observer && loadTrigger.value) observer.unobserve(loadTrigger.value);
});
</script>

<style>
@keyframes fade-in {
  from { opacity: 0; transform: translateY(20px) scale(0.95); }
  to { opacity: 1; transform: translateY(0) scale(1); }
}
.animate-fade-in { animation: fade-in 0.6s ease-in-out forwards; }
</style>
