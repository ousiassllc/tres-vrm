<script setup lang="ts">
import { AvatarStage } from '../../../../shared/components';
import { TresVrmInspector } from 'tres-vrm';
import { ASSETS } from '@tres-vrm/playground-shared';
</script>

<template>
  <AvatarStage :src="ASSETS.vrm.sampleA.url">
    <TresVrmInspector
      :enabled="true"
      panel="floating"
    />
  </AvatarStage>
</template>
