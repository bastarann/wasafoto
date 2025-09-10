<template>
  <div class="flex flex-col items-center justify-center mt-16 gap-8">
    <h1
      class="text-6xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-purple-500 animate-fade-in"
    >
      Привет, Vue 3!
    </h1>

    <div class="p-4 space-y-6 w-full">
      <!-- Первый StrokeTicker -->
      <StrokeTicker
        id="ticker1"
        text="СУЭНКО
Альфа-банк
Сбербанк
Такси Максим
Газпром
Транснефть
Регион 45
Корвет"
        :speed="80"
        :inertiaDuration="600"
        direction="left"
      />

      <!-- Второй StrokeTicker -->
      <StrokeTicker
        id="ticker2"
        text="Курганмашзавод
КОКБ
Vitamin
MOST
Bautiful Body
Hypercity
SOLO
Марани
КОКД
Брусника"
        :speed="80"
        :inertiaDuration="600"
        direction="right"
      />
    </div>
  </div>
</template>

<script setup>
import StrokeTicker from '@/components/StrokeTicker.vue';
</script>

<style>
@keyframes fadeIn {
  from { opacity: 0; transform: translateY(20px); }
  to { opacity: 1; transform: translateY(0); }
}
.animate-fade-in {
  animation: fadeIn 1s ease forwards;
}
</style>
