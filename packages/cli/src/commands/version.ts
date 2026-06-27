import { Command } from 'commander';
import axios from 'axios';
import { table } from 'table';

const REGISTRY_URL = process.env.NODENEST_REGISTRY || 'http://localhost:4000';

export const versionCommand = new Command('version')
  .description('List all versions of a component')
  .argument('<owner/component>', 'Component in owner/name format')
  .action(async (ref: string) => {
    try {
      const [owner, name] = ref.split('/');
      if (!owner || !name) {
        console.error('Invalid format. Use owner/component-name');
        return;
      }

      const { data } = await axios.get(`${REGISTRY_URL}/api/resolve/${owner}/${name}`);
      const component = data.component;

      const rows = [
        ['Version', 'Published', 'Dependencies'],
        ...component.versions.map((v: any) => [
          v.version,
          new Date(v.createdAt).toLocaleDateString(),
          v.dependencies ? Object.keys(v.dependencies).length.toString() : '0',
        ]),
      ];

      console.log(`\n${owner}/${component.name} - ${component.description}\n`);
      console.log(table(rows));
      console.log(`Latest: ${component.latestVersion}`);
    } catch (err: any) {
      console.error('Failed to fetch versions:', err.response?.data?.error || err.message);
    }
  });
