import express from 'express';
import helmet from 'helmet';
import compression from 'compression';
import morgan from 'morgan';
import axios from 'axios';
import { LRUCache } from 'lru-cache';
import path from 'path';
import fs from 'fs';
import dotenv from 'dotenv';

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const PORT = parseInt(process.env.CDN_PORT || '4001', 10);
const HOST = process.env.HOST || '0.0.0.0';
const REGISTRY_URL = process.env.REGISTRY_URL || 'http://localhost:4000';
const CACHE_TTL = parseInt(process.env.CDN_CACHE_TTL || '86400', 10);
const STORAGE_DIR = process.env.STORAGE_DIR || './data';

const cache = new LRUCache<string, { data: string; contentType: string; etag: string }>({
  max: 5000,
  ttl: CACHE_TTL * 1000,
});

const app = express();

app.use(helmet());
app.use(compression());
app.use(morgan('combined'));

const cdnDir = path.resolve(STORAGE_DIR, 'cdn');
if (!fs.existsSync(cdnDir)) {
  fs.mkdirSync(cdnDir, { recursive: true });
}

async function fetchFromRegistry(owner: string, name: string, version?: string) {
  const url = version
    ? `${REGISTRY_URL}/api/resolve/${owner}/${name}/${version}`
    : `${REGISTRY_URL}/api/resolve/${owner}/${name}`;

  const { data } = await axios.get(url);
  return data.component;
}

function bundleComponent(component: any): string {
  const version = component.versions[component.versions.length - 1];
  if (!version) return '';

  let code = `/* NodeNest Component: ${component.name}@${component.latestVersion} */\n`;
  code += `/* Framework: ${component.framework} */\n`;
  code += `/* Owner: ${component.owner?.username || 'unknown'} */\n\n`;

  for (const file of version.files) {
    code += `// --- ${file.name} ---\n`;
    code += file.content;
    code += '\n\n';
  }

  return code;
}

app.get('/:owner/:name', async (req, res) => {
  try {
    const { owner, name } = req.params;
    const cacheKey = `${owner}/${name}/latest`;

    const cached = cache.get(cacheKey);
    if (cached) {
      res.setHeader('Content-Type', cached.contentType);
      res.setHeader('ETag', cached.etag);
      res.setHeader('Cache-Control', `public, max-age=${CACHE_TTL}`);
      res.setHeader('X-Cache', 'HIT');
      res.send(cached.data);
      return;
    }

    const component = await fetchFromRegistry(owner, name);
    const bundle = bundleComponent(component);
    const etag = `"${component.latestVersion}-${Date.now()}"`;

    cache.set(cacheKey, {
      data: bundle,
      contentType: 'application/javascript; charset=utf-8',
      etag,
    });

    res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
    res.setHeader('ETag', etag);
    res.setHeader('Cache-Control', `public, max-age=${CACHE_TTL}`);
    res.setHeader('X-Cache', 'MISS');
    res.send(bundle);
  } catch (err: any) {
    if (err.response?.status === 404) {
      res.status(404).json({ error: 'Component not found' });
    } else {
      console.error('CDN fetch error:', err.message);
      res.status(502).json({ error: 'Failed to fetch component from registry' });
    }
  }
});

app.get('/:owner/:name/:version', async (req, res) => {
  try {
    const { owner, name, version } = req.params;
    const cacheKey = `${owner}/${name}/${version}`;

    const cached = cache.get(cacheKey);
    if (cached) {
      res.setHeader('Content-Type', cached.contentType);
      res.setHeader('ETag', cached.etag);
      res.setHeader('Cache-Control', `public, max-age=${CACHE_TTL}`);
      res.setHeader('X-Cache', 'HIT');
      res.send(cached.data);
      return;
    }

    const component = await fetchFromRegistry(owner, name, version);
    const bundle = bundleComponent(component);
    const etag = `"${version}-${Date.now()}"`;

    cache.set(cacheKey, {
      data: bundle,
      contentType: 'application/javascript; charset=utf-8',
      etag,
    });

    res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
    res.setHeader('ETag', etag);
    res.setHeader('Cache-Control', `public, max-age=${CACHE_TTL}`);
    res.setHeader('X-Cache', 'MISS');
    res.send(bundle);
  } catch (err: any) {
    if (err.response?.status === 404) {
      res.status(404).json({ error: 'Component or version not found' });
    } else {
      console.error('CDN fetch error:', err.message);
      res.status(502).json({ error: 'Failed to fetch component from registry' });
    }
  }
});

app.get('/health', (_req, res) => {
  res.json({
    status: 'ok',
    cacheSize: cache.size,
    timestamp: new Date().toISOString(),
  });
});

app.listen(PORT, HOST, () => {
  console.log(`NodeNest CDN running at http://${HOST}:${PORT}`);
  console.log(`Cache max: ${cache.max} items, TTL: ${CACHE_TTL}s`);
});
