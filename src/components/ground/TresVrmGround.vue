<script setup lang="ts">
import { onScopeDispose, watchEffect, type PropType } from 'vue';
import { Color, Mesh, MeshStandardMaterial, PlaneGeometry, ShadowMaterial } from 'three';
import { useTresContext } from '@tresjs/core';

const props = defineProps({
  size: { type: Number, default: 4 },
  shadow: { type: Boolean, default: true },
  color: { type: [String, Object] as PropType<string | Color>, default: '#1a1a1a' },
  opacity: { type: Number, default: 0.6 },
});

const tres = useTresContext();
let mesh: Mesh | null = null;

watchEffect(() => {
  const scene = tres.scene.value;
  if (!scene) return;
  if (mesh) {
    scene.remove(mesh);
    mesh.geometry.dispose();
    (mesh.material as { dispose: () => void }).dispose();
    mesh = null;
  }
  const geom = new PlaneGeometry(props.size, props.size);
  const mat = props.shadow
    ? new ShadowMaterial({ opacity: props.opacity })
    : new MeshStandardMaterial({
        color: typeof props.color === 'string' ? new Color(props.color) : props.color,
        opacity: props.opacity,
        transparent: props.opacity < 1,
      });
  mesh = new Mesh(geom, mat);
  mesh.rotation.x = -Math.PI / 2;
  mesh.receiveShadow = props.shadow;
  mesh.name = 'TresVrmGround';
  scene.add(mesh);
});

onScopeDispose(() => {
  if (!mesh) return;
  mesh.parent?.remove(mesh);
  mesh.geometry.dispose();
  (mesh.material as { dispose: () => void }).dispose();
  mesh = null;
});
</script>

<template><slot /></template>
