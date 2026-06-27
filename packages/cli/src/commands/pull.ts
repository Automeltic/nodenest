import { Command } from 'commander';
import axios from 'axios';
import fs from 'fs';
import path from 'path';
import ora from 'ora';

const REGISTRY_URL = process.env.NODENEST_REGISTRY || 'http://localhost:4000';

export const pullCommand = new Command('pull')
  .description('Pull a component from the NodeNest registry')
  .argument('<owner/component>', 'Component in owner/name format')
  .argument('[version]', 'Version to pull (defaults to latest)')
  .option('-o, --output <dir>', 'Output directory', '.')
  .action(async (ref: string, version: string | undefined, options: { output: string }) => {
    const spinner = ora('Fetching component...').start();
    try {
      const [owner, name] = ref.split('/');
      if (!owner || !name) {
        spinner.fail('Invalid format. Use owner/component-name');
        return;
      }

      const url = version
        ? `${REGISTRY_URL}/api/resolve/${owner}/${name}/${version}`
        : `${REGISTRY_URL}/api/resolve/${owner}/${name}`;

      const { data } = await axios.get(url);
      const component = data.component;
      const ver = component.versions[component.versions.length - 1];

      const outputDir = path.resolve(process.cwd(), options.output, name);
      fs.mkdirSync(path.join(outputDir, 'src'), { recursive: true });

      for (const file of ver.files) {
        fs.writeFileSync(path.join(outputDir, 'src', file.name), file.content);
      }

      const pkg = {
        name: component.name,
        version: ver.version,
        description: component.description,
        framework: component.framework,
        main: 'src/index.js',
        dependencies: ver.dependencies || {},
      };
      fs.writeFileSync(path.join(outputDir, 'package.json'), JSON.stringify(pkg, null, 2));

      const manifest = {
        name: component.name,
        version: ver.version,
        description: component.description,
        framework: component.framework,
        files: ver.files.map((f: any) => `src/${f.name}`),
        exports: { default: 'src/index.js' },
      };
      fs.writeFileSync(path.join(outputDir, 'nodenest.json'), JSON.stringify(manifest, null, 2));

      spinner.succeed(`Pulled ${owner}/${name}@${ver.version} to ${outputDir}`);
    } catch (err: any) {
      spinner.fail(err.response?.data?.error || err.message);
    }
  });
