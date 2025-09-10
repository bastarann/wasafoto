<template>
  <div class="min-h-screen bg-gradient-to-br from-indigo-900 via-purple-800 to-pink-700 text-white font-sans">
    <nav class="p-6 flex justify-center gap-10 bg-black/30 backdrop-blur-md rounded-b-xl shadow-lg">
      <router-link to="/" class="hover:text-cyan-400 transition-all">Главная</router-link>
      <router-link to="/about" class="hover:text-cyan-400 transition-all">О сайте</router-link>
    </nav>
    <router-view />
  </div>
</template>


