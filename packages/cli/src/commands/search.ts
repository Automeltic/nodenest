import { Command } from 'commander';
import axios from 'axios';
import { table } from 'table';

const REGISTRY_URL = process.env.NODENEST_REGISTRY || 'http://localhost:4000';

export const searchCommand = new Command('search')
  .description('Search for components in the NodeNest registry')
  .argument('[query]', 'Search query')
  .option('-f, --framework <framework>', 'Filter by framework')
  .option('-t, --tags <tags>', 'Filter by tags (comma-separated)')
  .option('-l, --limit <number>', 'Results per page', '10')
  .action(async (query: string | undefined, options: { framework?: string; tags?: string; limit: string }) => {
    try {
      const params: Record<string, string> = { limit: options.limit };
      if (query) params.q = query;
      if (options.framework) params.framework = options.framework;
      if (options.tags) params.tags = options.tags;

      const { data } = await axios.get(`${REGISTRY_URL}/api/search`, { params });

      if (data.components.length === 0) {
        console.log('No components found.');
        return;
      }

      const rows = [
        ['Name', 'Owner', 'Version', 'Framework', 'Downloads', 'Stars'],
        ...data.components.map((c: any) => [
          c.name,
          c.owner?.username || 'unknown',
          c.latestVersion,
          c.framework,
          c.downloads.toString(),
          c.stars.toString(),
        ]),
      ];

      console.log(table(rows));
      console.log(`Page ${data.pagination.page} of ${data.pagination.pages} (${data.pagination.total} total)`);
    } catch (err: any) {
      console.error('Search failed:', err.response?.data?.error || err.message);
    }
  });
