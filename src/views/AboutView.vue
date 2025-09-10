<template>
  <div class="flex flex-col items-center justify-center mt-16 gap-6 px-6 text-center">
    <h1 class="text-5xl font-extrabold text-cyan-400 animate-fade-in">О проекте</h1>
    <p class="text-white/80 max-w-xl animate-fade-in delay-200">
      Этот сайт сделан на Vue 3 + Vite с TailwindCSS. Используются градиенты, карточки с hover-эффектами, анимация текста и футуристический дизайн.
    </p>
    <router-link to="/" class="mt-6 bg-purple-500 text-white px-8 py-3 rounded-xl font-semibold hover:bg-purple-400 transition transform hover:scale-105">
      На главную
    </router-link>
  </div>
</template>

<style>
@keyframes fadeIn {
  from { opacity: 0; transform: translateY(20px); }
  to { opacity: 1; transform: translateY(0); }
}
.animate-fade-in {
  animation: fadeIn 1s ease forwards;
}
.animate-fade-in.delay-200 {
  animation-delay: 0.2s;
}
</style>
