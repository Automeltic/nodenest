import { loadComponent } from '@nodenest/runtime';

interface AngularComponentConfig {
  owner: string;
  name: string;
  version?: string;
  props?: Record<string, unknown>;
  hotReload?: boolean;
}

export class AngularNodeNestDirective {
  private element: HTMLElement;
  private config: AngularComponentConfig;

  constructor(element: HTMLElement, config: AngularComponentConfig) {
    this.element = element;
    this.config = config;
  }

  async ngOnInit() {
    try {
      await loadComponent({
        owner: this.config.owner,
        name: this.config.name,
        version: this.config.version,
        mount: this.element,
        props: this.config.props,
      });
    } catch (err: any) {
      this.element.innerHTML = `<div style="color:red">Error: ${err.message}</div>`;
    }
  }

  ngOnDestroy() {
    this.element.innerHTML = '';
  }
}

export function createAngularComponent(config: AngularComponentConfig) {
  return {
    selector: `nn-${config.owner}-${config.name}`,
    template: '<div #container></div>',
  };
}
