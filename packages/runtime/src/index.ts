let CDN_BASE = 'http://localhost:4001';

interface ComponentConfig {
  owner: string;
  name: string;
  version?: string;
  props?: Record<string, unknown>;
  mount?: string | HTMLElement;
  onLoad?: (component: any) => void;
  onError?: (error: Error) => void;
}

interface LoadedComponent {
  owner: string;
  name: string;
  version: string;
  module: any;
  mount: (el: HTMLElement, props?: Record<string, unknown>) => void;
  unmount: (el: HTMLElement) => void;
  update: (el: HTMLElement, props: Record<string, unknown>) => void;
}

const componentCache = new Map<string, LoadedComponent>();
const scriptCache = new Map<string, HTMLScriptElement>();
const hotReloadCallbacks = new Map<string, Array<() => void>>();

function getCacheKey(owner: string, name: string, version?: string): string {
  return `${owner}/${name}${version ? `@${version}` : '@latest'}`;
}

async function loadScript(url: string): Promise<void> {
  if (scriptCache.has(url)) {
    return;
  }

  return new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = url;
    script.async = true;
    script.crossOrigin = 'anonymous';

    script.onload = () => {
      scriptCache.set(url, script);
      resolve();
    };
    script.onerror = () => reject(new Error(`Failed to load script: ${url}`));

    document.head.appendChild(script);
  });
}

function createComponentProxy(owner: string, name: string, version: string, module: any): LoadedComponent {
  const key = getCacheKey(owner, name, version);

  const component: LoadedComponent = {
    owner,
    name,
    version,
    module,
    mount(el: HTMLElement, props?: Record<string, unknown>) {
      if (typeof module.default === 'function') {
        const instance = module.default(props || {});
        if (instance instanceof HTMLElement) {
          el.appendChild(instance);
        } else if (typeof instance === 'string') {
          el.innerHTML = instance;
        } else if (instance && typeof instance === 'object' && instance.render) {
          el.appendChild(instance.render());
        }
      }
    },
    unmount(el: HTMLElement) {
      el.innerHTML = '';
    },
    update(el: HTMLElement, props: Record<string, unknown>) {
      el.innerHTML = '';
      this.mount(el, props);
    },
  };

  componentCache.set(key, component);
  return component;
}

export async function loadComponent(config: ComponentConfig): Promise<LoadedComponent> {
  const { owner, name, version } = config;
  const key = getCacheKey(owner, name, version);

  if (componentCache.has(key)) {
    return componentCache.get(key)!;
  }

  const url = version
    ? `${CDN_BASE}/${owner}/${name}/${version}`
    : `${CDN_BASE}/${owner}/${name}`;

  try {
    await loadScript(url);

    const globalKey = `${owner}_${name}`.replace(/[^a-zA-Z0-9_]/g, '_');
    const module = (window as any)[globalKey] || {};

    const component = createComponentProxy(owner, name, version || 'latest', module);

    if (config.onLoad) {
      config.onLoad(component);
    }

    if (config.mount) {
      const el = typeof config.mount === 'string'
        ? document.querySelector(config.mount)
        : config.mount;

      if (el) {
        component.mount(el as HTMLElement, config.props);
      }
    }

    return component;
  } catch (error) {
    if (config.onError) {
      config.onError(error as Error);
    }
    throw error;
  }
}

export function getComponent(owner: string, name: string, version?: string): LoadedComponent | undefined {
  return componentCache.get(getCacheKey(owner, name, version));
}

export function unloadComponent(owner: string, name: string, version?: string): void {
  const key = getCacheKey(owner, name, version);
  const component = componentCache.get(key);
  if (component) {
    componentCache.delete(key);
  }
}

export function enableHotReload(owner: string, name: string, interval = 3000): () => void {
  const key = getCacheKey(owner, name);
  const checkVersion = async () => {
    try {
      const response = await fetch(`${CDN_BASE}/${owner}/${name}`);
      const newScript = response.clone();

      const component = componentCache.get(key);
      if (component) {
        const oldVersion = component.version;
        const newVersion = response.headers.get('ETag') || '';

        if (newVersion !== oldVersion) {
          const freshComponent = await loadComponent({ owner, name });
          const callbacks = hotReloadCallbacks.get(key) || [];
          callbacks.forEach((cb) => cb());
        }
      }
    } catch {
      // Silently retry on next interval
    }
  };

  const intervalId = setInterval(checkVersion, interval);

  return () => clearInterval(intervalId);
}

export function onHotReload(owner: string, name: string, callback: () => void): () => void {
  const key = getCacheKey(owner, name);
  if (!hotReloadCallbacks.has(key)) {
    hotReloadCallbacks.set(key, []);
  }
  hotReloadCallbacks.get(key)!.push(callback);

  return () => {
    const callbacks = hotReloadCallbacks.get(key);
    if (callbacks) {
      const idx = callbacks.indexOf(callback);
      if (idx >= 0) callbacks.splice(idx, 1);
    }
  };
}

export function setCDNBase(url: string): void {
  CDN_BASE = url;
}

export default {
  loadComponent,
  getComponent,
  unloadComponent,
  enableHotReload,
  onHotReload,
  setCDNBase,
};
