import { Command } from 'commander';
import axios from 'axios';
import fs from 'fs';
import path from 'path';
import ora from 'ora';
import { getCredentials } from '../utils/auth';

const REGISTRY_URL = process.env.NODENEST_REGISTRY || 'http://localhost:4000';

export const publishCommand = new Command('publish')
  .description('Publish a component to the NodeNest registry')
  .argument('[directory]', 'Component directory', '.')
  .option('--public', 'Make component public', true)
  .option('--private', 'Make component private')
  .action(async (directory: string, options: { public?: boolean; private?: boolean }) => {
    const spinner = ora('Preparing component...').start();
    try {
      const targetDir = path.resolve(process.cwd(), directory);
      const pkgPath = path.join(targetDir, 'package.json');
      const manifestPath = path.join(targetDir, 'nodenest.json');

      if (!fs.existsSync(pkgPath)) {
        spinner.fail('No package.json found. Run `nodenest init` first.');
        return;
      }

      const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf-8'));
      const manifest = fs.existsSync(manifestPath)
        ? JSON.parse(fs.readFileSync(manifestPath, 'utf-8'))
        : {};

      const srcDir = path.join(targetDir, 'src');
      if (!fs.existsSync(srcDir)) {
        spinner.fail('No src/ directory found.');
        return;
      }

      const files = fs.readdirSync(srcDir).map((f) => ({
        name: f,
        content: fs.readFileSync(path.join(srcDir, f), 'utf-8'),
        type: path.extname(f).slice(1) || 'js',
      }));

      const credentials = getCredentials();
      if (!credentials) {
        spinner.fail('Not logged in. Run `nodenest login` first.');
        return;
      }

      const headers = { Authorization: `Bearer ${credentials.token}` };

      spinner.text = 'Checking if component exists...';
      let componentId: string;

      try {
        const searchRes = await axios.get(`${REGISTRY_URL}/api/components`, {
          headers,
          params: { search: pkg.name, limit: 1 },
        });
        const existing = searchRes.data.components.find(
          (c: any) => c.name === pkg.name && c.owner?.username === credentials.user.username
        );

        if (existing) {
          componentId = existing._id;
          spinner.text = `Publishing version ${pkg.version}...`;
          await axios.post(
            `${REGISTRY_URL}/api/components/${componentId}/versions`,
            {
              version: pkg.version,
              files,
              manifest,
              dependencies: pkg.dependencies || {},
            },
            { headers }
          );
        } else {
          spinner.text = 'Creating component...';
          const createRes = await axios.post(
            `${REGISTRY_URL}/api/components`,
            {
              name: pkg.name,
              description: pkg.description || manifest.description || '',
              framework: pkg.framework || manifest.framework || 'vanilla',
              tags: pkg.keywords || manifest.tags || [],
              keywords: pkg.keywords || [],
              isPublic: options.private ? false : true,
            },
            { headers }
          );
          componentId = createRes.data.component._id;

          spinner.text = `Publishing version ${pkg.version}...`;
          await axios.post(
            `${REGISTRY_URL}/api/components/${componentId}/versions`,
            {
              version: pkg.version,
              files,
              manifest,
              dependencies: pkg.dependencies || {},
            },
            { headers }
          );
        }

        spinner.succeed(`Published ${pkg.name}@${pkg.version} to NodeNest registry`);
        console.log(`  View at: ${REGISTRY_URL}/api/components/${componentId}`);
      } catch (err: any) {
        spinner.fail(err.response?.data?.error || err.message);
      }
    } catch (err: any) {
      spinner.fail(err.message);
    }
  });
