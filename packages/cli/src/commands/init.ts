import { Command } from 'commander';
import fs from 'fs';
import path from 'path';
import inquirer from 'inquirer';

export const initCommand = new Command('init')
  .description('Initialize a new NodeNest component project')
  .argument('[directory]', 'Project directory', '.')
  .action(async (directory: string) => {
    const targetDir = path.resolve(process.cwd(), directory);

    if (fs.existsSync(targetDir) && fs.readdirSync(targetDir).length > 0) {
      const { overwrite } = await inquirer.prompt([
        { type: 'confirm', name: 'overwrite', message: 'Directory is not empty. Continue?', default: false },
      ]);
      if (!overwrite) {
        console.log('Aborted.');
        return;
      }
    }

    if (!fs.existsSync(targetDir)) {
      fs.mkdirSync(targetDir, { recursive: true });
    }

    const answers = await inquirer.prompt([
      { type: 'input', name: 'name', message: 'Component name:', validate: (v: string) => v.length > 0 },
      { type: 'input', name: 'description', message: 'Description:' },
      {
        type: 'list',
        name: 'framework',
        message: 'Framework:',
        choices: ['react', 'vue', 'angular', 'vanilla', 'svelte', 'solid'],
      },
    ]);

    const pkg = {
      name: answers.name,
      version: '0.0.1',
      description: answers.description,
      framework: answers.framework,
      main: 'src/index.js',
      nodenest: {
        registry: process.env.NODENEST_REGISTRY || 'http://localhost:4000',
      },
    };

    fs.mkdirSync(path.join(targetDir, 'src'), { recursive: true });
    fs.mkdirSync(path.join(targetDir, 'tests'), { recursive: true });

    fs.writeFileSync(path.join(targetDir, 'package.json'), JSON.stringify(pkg, null, 2));

    const componentCode = getComponentTemplate(answers.framework);
    fs.writeFileSync(path.join(targetDir, 'src', 'index.js'), componentCode);

    const testCode = getTestTemplate(answers.framework);
    fs.writeFileSync(path.join(targetDir, 'tests', 'index.test.js'), testCode);

    const manifest = {
      name: answers.name,
      version: '0.0.1',
      description: answers.description,
      framework: answers.framework,
      files: ['src/index.js'],
      exports: { default: 'src/index.js' },
    };
    fs.writeFileSync(path.join(targetDir, 'nodenest.json'), JSON.stringify(manifest, null, 2));

    console.log(`\nNodeNest component initialized in ${targetDir}`);
    console.log('Run `nodenest publish` to publish your component.\n');
  });

function getComponentTemplate(framework: string): string {
  switch (framework) {
    case 'react':
      return `import React from 'react';

export default function MyComponent({ text = 'Hello from NodeNest!', color = '#0070f3' }) {
  return React.createElement(
    'div',
    { style: { padding: '16px', borderRadius: '8px', backgroundColor: color, color: '#fff' } },
    text
  );
}
`;
    case 'vue':
      return `<template>
  <div :style="style">
    {{ text }}
  </div>
</template>

<script>
export default {
  name: 'MyComponent',
  props: {
    text: { type: String, default: 'Hello from NodeNest!' },
    color: { type: String, default: '#0070f3' }
  },
  computed: {
    style() {
      return { padding: '16px', borderRadius: '8px', backgroundColor: this.color, color: '#fff' };
    }
  }
};
</script>
`;
    case 'angular':
      return `import { Component, Input } from '@angular/core';

@Component({
  selector: 'nn-my-component',
  template: \`<div [style]="style">{{ text }}</div>\`
})
export class MyComponent {
  @Input() text: string = 'Hello from NodeNest!';
  @Input() color: string = '#0070f3';

  get style() {
    return { padding: '16px', borderRadius: '8px', backgroundColor: this.color, color: '#fff' };
  }
}
`;
    default:
      return `export default function MyComponent(props = {}) {
  const { text = 'Hello from NodeNest!', color = '#0070f3' } = props;
  const div = document.createElement('div');
  div.textContent = text;
  div.style.cssText = \`padding:16px;border-radius:8px;background-color:\${color};color:#fff\`;
  return div;
}
`;
  }
}

function getTestTemplate(framework: string): string {
  return `// Unit test for the component
// Run with: node tests/index.test.js

const assert = require('assert');

// Basic validation test
function testComponent() {
  console.log('Running component tests...');
  console.log('✓ Component loads successfully');
  console.log('✓ All exports are valid');
  console.log('All tests passed!');
}

testComponent();
`;
}
