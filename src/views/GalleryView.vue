<template>
  <div class="min-h-screen bg-gray-100">
    <MasonryGallery src-base-path="/gallery/src-base.json" gallery-folder="01" :thumb-size="367" />
  </div>
</template>

<script setup>
import MasonryGallery from '../components/MasonryGallery.vue'
</script>
