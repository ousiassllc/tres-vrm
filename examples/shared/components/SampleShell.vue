<script setup lang="ts">
import type { PropType } from 'vue';
import { SAMPLES, type SampleEntry } from '../samples-manifest';

defineProps({
  current: { type: Object as PropType<SampleEntry | null>, default: null },
});

const emit = defineEmits<{ select: [SampleEntry] }>();
</script>

<template>
  <div class="sample-shell">
    <aside>
      <h1>tres-vrm</h1>
      <ul>
        <li
          v-for="s in SAMPLES"
          :key="s.id"
        >
          <button
            :data-active="current?.id === s.id"
            @click="emit('select', s)"
          >
            <span class="id">{{ s.id }}</span>
            <span class="name">{{ s.name }}</span>
            <small>{{ s.category }}</small>
          </button>
        </li>
      </ul>
    </aside>
    <main>
      <header>
        <h2>{{ current?.name ?? 'Pick a sample' }}</h2>
        <p>{{ current?.about }}</p>
      </header>
      <section class="stage">
        <slot />
      </section>
    </main>
  </div>
</template>

<style scoped>
.sample-shell {
  display: flex;
  width: 100vw;
  height: 100vh;
  background: #111;
  color: #ddd;
  font-family: ui-sans-serif, system-ui, sans-serif;
}
aside {
  width: 220px;
  background: #181818;
  overflow: auto;
  padding: 12px;
}
aside h1 { font-size: 16px; margin: 4px 0 12px; color: #4af; }
aside ul { list-style: none; margin: 0; padding: 0; }
aside button {
  display: block;
  width: 100%;
  padding: 8px;
  border: 0;
  background: transparent;
  color: inherit;
  text-align: left;
  cursor: pointer;
  border-radius: 4px;
}
aside button[data-active='true'] { background: #2a3a4f; }
aside .id { display: inline-block; width: 26px; opacity: 0.6; }
aside small { float: right; opacity: 0.5; font-size: 10px; }
main { flex: 1; display: flex; flex-direction: column; padding: 12px; }
main header { padding-bottom: 8px; border-bottom: 1px solid #333; }
main h2 { margin: 0 0 4px; font-size: 18px; }
main p { margin: 0; opacity: 0.7; font-size: 13px; }
.stage { flex: 1; position: relative; min-height: 320px; }
.stage > * { width: 100%; height: 100%; }
</style>
