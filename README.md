# tres-vrm

VRM avatar integration for [TresJS](https://tresjs.org/) (Vue 3 + Three.js) and Nuxt 3.

```vue
<script setup lang="ts">
import { TresCanvas } from '@tresjs/core';
import { TresVrm, TresVrmLookAt } from 'tres-vrm';
</script>

<template>
  <TresCanvas>
    <TresPerspectiveCamera :position="[0, 1.4, 2]" />
    <TresVrm src="/avatar.vrm">
      <TresVrmLookAt target="pointer" />
    </TresVrm>
  </TresCanvas>
</template>
```

See `docs/` for the full specification.

## Install

```bash
bun add tres-vrm @pixiv/three-vrm three @tresjs/core vue
```

## Nuxt

```ts
export default defineNuxtConfig({
  modules: ['@tresjs/nuxt', 'tres-vrm/nuxt'],
  tresVrm: { devtools: true },
});
```

## License

MIT. The library does not enforce VRM license terms (`meta.allowedUserName`, etc.) — surface them via `useVrmMeta` and respect them in your application.
