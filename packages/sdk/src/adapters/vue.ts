// @ts-nocheck
import { loadComponent, enableHotReload } from '@nodenest/runtime';

interface VueComponentOptions {
  owner: string;
  name: string;
  version?: string;
  props?: Record<string, unknown>;
  hotReload?: boolean;
}

export function createVueAdapter(options: VueComponentOptions) {
  return {
    data() {
      return { nnLoading: true, nnError: null };
    },
    mounted() {
      this.loadComponent(this.$el);
    },
    beforeUnmount() {
      if (this.$el) this.$el.innerHTML = '';
    },
    methods: {
      async loadComponent(el) {
        try {
          this.nnLoading = true;
          this.nnError = null;
          await loadComponent({
            owner: options.owner,
            name: options.name,
            version: options.version,
            mount: el,
            props: options.props || {},
          });
          this.nnLoading = false;
          if (options.hotReload) enableHotReload(options.owner, options.name);
        } catch (err) {
          this.nnError = err.message;
          this.nnLoading = false;
        }
      },
    },
    template: `<div data-nodenest-component="${options.owner}/${options.name}"><div v-if="nnLoading" style="padding:8px;color:#666;">Loading...</div><div v-if="nnError" style="padding:8px;color:red;">Error: {{ nnError }}</div></div>`,
  };
}
