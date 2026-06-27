<template>
  <div id="app">
    <h1>NodeNest Vue Example</h1>
    <p>This component is loaded dynamically from the NodeNest registry:</p>
    <div ref="componentContainer"></div>
  </div>
</template>

<script>
import { createVueAdapter } from '@nodenest/sdk';

export default {
  name: 'App',
  mounted() {
    const adapter = createVueAdapter({
      owner: 'testuser',
      name: 'test-button',
      props: { text: 'Hello from Vue!', color: '#42b883' },
      hotReload: true,
    });
    adapter.mounted.call(this);
  },
  beforeUnmount() {
    if (this.$refs.componentContainer) {
      this.$refs.componentContainer.innerHTML = '';
    }
  },
};
</script>
