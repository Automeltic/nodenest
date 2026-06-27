import { Command } from 'commander';
import axios from 'axios';
import { table } from 'table';

const REGISTRY_URL = process.env.NODENEST_REGISTRY || 'http://localhost:4000';

export const infoCommand = new Command('info')
  .description('Show detailed information about a component')
  .argument('<owner/component>', 'Component in owner/name format')
  .action(async (ref: string) => {
    try {
      const [owner, name] = ref.split('/');
      if (!owner || !name) {
        console.error('Invalid format. Use owner/component-name');
        return;
      }

      const { data } = await axios.get(`${REGISTRY_URL}/api/resolve/${owner}/${name}`);
      const c = data.component;

      console.log(`\n${c.name}@${c.latestVersion}`);
      console.log('='.repeat(50));
      console.log(`  Description: ${c.description}`);
      console.log(`  Owner:       ${c.owner?.username || 'unknown'}`);
      console.log(`  Framework:   ${c.framework}`);
      console.log(`  License:     ${c.license || 'Not specified'}`);
      console.log(`  Downloads:   ${c.downloads}`);
      console.log(`  Stars:       ${c.stars}`);
      console.log(`  Public:      ${c.isPublic ? 'Yes' : 'No'}`);
      console.log(`  Tags:        ${(c.tags || []).join(', ') || 'None'}`);
      console.log(`  Versions:    ${c.versions.length}`);
      console.log(`  Updated:     ${new Date(c.updatedAt).toLocaleString()}`);
      console.log('');
    } catch (err: any) {
      console.error('Failed to fetch info:', err.response?.data?.error || err.message);
    }
  });
