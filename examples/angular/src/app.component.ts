import { Component, ElementRef, OnInit, OnDestroy } from '@angular/core';
import { AngularNodeNestDirective } from '@nodenest/sdk';

@Component({
  selector: 'app-root',
  template: `
    <div style="padding: 40px; font-family: sans-serif;">
      <h1>NodeNest Angular Example</h1>
      <p>This component is loaded dynamically from the NodeNest registry:</p>
      <div #componentContainer></div>
    </div>
  `,
})
export class AppComponent implements OnInit, OnDestroy {
  private directive!: AngularNodeNestDirective;

  constructor(private elementRef: ElementRef) {}

  ngOnInit() {
    const container = this.elementRef.nativeElement.querySelector('#componentContainer');
    this.directive = new AngularNodeNestDirective(container, {
      owner: 'testuser',
      name: 'test-button',
      props: { text: 'Hello from Angular!', color: '#dd0031' },
      hotReload: true,
    });
    this.directive.ngOnInit();
  }

  ngOnDestroy() {
    if (this.directive) {
      this.directive.ngOnDestroy();
    }
  }
}
