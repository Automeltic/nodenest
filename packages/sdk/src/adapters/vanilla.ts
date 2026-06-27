import { loadComponent, getComponent, unloadComponent, enableHotReload, onHotReload, setCDNBase } from '@nodenest/runtime';

interface VanillaComponentConfig {
  owner: string;
  name: string;
  version?: string;
  props?: Record<string, unknown>;
  hotReload?: boolean;
}

export function createVanillaComponent(config: VanillaComponentConfig) {
  let element: HTMLElement | null = null;

  return {
    async mount(container: HTMLElement) {
      element = container;
      try {
        await loadComponent({
          owner: config.owner,
          name: config.name,
          version: config.version,
          mount: container,
          props: config.props,
        });

        if (config.hotReload) {
          enableHotReload(config.owner, config.name);
        }
      } catch (err: any) {
        container.innerHTML = `<div style="color:red">Error: ${err.message}</div>`;
      }
    },
    unmount() {
      if (element) {
        unloadComponent(config.owner, config.name, config.version);
        element.innerHTML = '';
        element = null;
      }
    },
    update(props: Record<string, unknown>) {
      if (element) {
        const component = getComponent(config.owner, config.name, config.version);
        if (component) {
          component.update(element, props);
        }
      }
    },
  };
}

export { setCDNBase, onHotReload };
