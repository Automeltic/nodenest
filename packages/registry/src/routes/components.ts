import { Router, Response } from 'express';
import { z } from 'zod';
import * as semver from 'semver';
import { Component } from '../models/Component';
import { authenticate, optionalAuth, AuthRequest } from '../middleware/auth';

const router = Router();

const createComponentSchema = z.object({
  name: z.string().min(1).max(64),
  description: z.string().min(1).max(500),
  framework: z.enum(['react', 'vue', 'angular', 'vanilla', 'svelte', 'solid']),
  tags: z.array(z.string()).optional(),
  keywords: z.array(z.string()).optional(),
  isPublic: z.boolean().optional(),
  homepage: z.string().url().optional(),
  repository: z.string().optional(),
  license: z.string().optional(),
});

const publishVersionSchema = z.object({
  version: z.string().refine((v) => semver.valid(v) !== null, { message: 'Invalid semver version' }),
  files: z.array(
    z.object({
      name: z.string(),
      content: z.string(),
      type: z.string(),
    })
  ).min(1),
  manifest: z.record(z.unknown()).optional(),
  dependencies: z.record(z.string()).optional(),
});

router.post('/', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const data = createComponentSchema.parse(req.body);

    const existing = await Component.findOne({ name: data.name, owner: req.user!.id });
    if (existing) {
      res.status(409).json({ error: 'Component with this name already exists for this user' });
      return;
    }

    const component = new Component({
      ...data,
      owner: req.user!.id,
      latestVersion: '0.0.1',
      versions: [{
        version: '0.0.1',
        files: [],
        manifest: {},
        createdAt: new Date(),
      }],
    });
    await component.save();

    res.status(201).json({ component });
  } catch (err) {
    if (err instanceof z.ZodError) {
      res.status(400).json({ error: 'Validation error', details: err.errors });
      return;
    }
    res.status(500).json({ error: 'Failed to create component' });
  }
});

router.get('/', optionalAuth, async (req: AuthRequest, res: Response) => {
  try {
    const {
      page = '1',
      limit = '20',
      framework,
      tag,
      search,
      owner,
      sort = 'updatedAt',
    } = req.query as Record<string, string>;

    const query: Record<string, unknown> = {};

    if (req.user) {
      query.$or = [{ isPublic: true }, { owner: req.user.id }];
    } else {
      query.isPublic = true;
    }

    if (framework) query.framework = framework;
    if (tag) query.tags = tag;
    if (owner) query.owner = owner;
    if (search) {
      query.$text = { $search: search };
    }

    const sortOptions: Record<string, 1 | -1> = {};
    if (sort === 'downloads') sortOptions.downloads = -1;
    else if (sort === 'stars') sortOptions.stars = -1;
    else if (sort === 'name') sortOptions.name = 1;
    else sortOptions.updatedAt = -1;

    const skip = (parseInt(page, 10) - 1) * parseInt(limit, 10);
    const components = await Component.find(query)
      .sort(sortOptions)
      .skip(skip)
      .limit(parseInt(limit, 10))
      .populate('owner', 'username displayName avatarUrl')
      .select('-versions.files.content');

    const total = await Component.countDocuments(query);

    res.json({
      components,
      pagination: {
        page: parseInt(page, 10),
        limit: parseInt(limit, 10),
        total,
        pages: Math.ceil(total / parseInt(limit, 10)),
      },
    });
  } catch {
    res.status(500).json({ error: 'Failed to list components' });
  }
});

router.get('/:id', optionalAuth, async (req: AuthRequest, res: Response) => {
  try {
    const component = await Component.findById(req.params.id)
      .populate('owner', 'username displayName avatarUrl');

    if (!component) {
      res.status(404).json({ error: 'Component not found' });
      return;
    }

    if (!component.isPublic && (!req.user || component.owner._id.toString() !== req.user.id)) {
      res.status(403).json({ error: 'Access denied' });
      return;
    }

    res.json({ component });
  } catch {
    res.status(500).json({ error: 'Failed to fetch component' });
  }
});

router.put('/:id', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const component = await Component.findById(req.params.id);
    if (!component) {
      res.status(404).json({ error: 'Component not found' });
      return;
    }
    if (component.owner.toString() !== req.user!.id && req.user!.role !== 'admin') {
      res.status(403).json({ error: 'Access denied' });
      return;
    }

    const allowed = ['description', 'tags', 'keywords', 'isPublic', 'homepage', 'repository', 'license'];
    for (const key of allowed) {
      if (req.body[key] !== undefined) {
        component.set(key, req.body[key]);
      }
    }
    await component.save();

    res.json({ component });
  } catch {
    res.status(500).json({ error: 'Failed to update component' });
  }
});

router.delete('/:id', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const component = await Component.findById(req.params.id);
    if (!component) {
      res.status(404).json({ error: 'Component not found' });
      return;
    }
    if (component.owner.toString() !== req.user!.id && req.user!.role !== 'admin') {
      res.status(403).json({ error: 'Access denied' });
      return;
    }

    await Component.findByIdAndDelete(req.params.id);
    res.json({ message: 'Component deleted' });
  } catch {
    res.status(500).json({ error: 'Failed to delete component' });
  }
});

router.post('/:id/versions', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const data = publishVersionSchema.parse(req.body);

    const component = await Component.findById(req.params.id);
    if (!component) {
      res.status(404).json({ error: 'Component not found' });
      return;
    }
    if (component.owner.toString() !== req.user!.id && req.user!.role !== 'admin') {
      res.status(403).json({ error: 'Access denied' });
      return;
    }

    const existingVersion = component.versions.find((v) => v.version === data.version);
    if (existingVersion) {
      res.status(409).json({ error: `Version ${data.version} already exists` });
      return;
    }

    const newVersion = {
      version: data.version,
      files: data.files,
      manifest: data.manifest || {},
      dependencies: data.dependencies,
      createdAt: new Date(),
    };

    component.versions.push(newVersion);
    if (semver.gt(data.version, component.latestVersion)) {
      component.latestVersion = data.version;
    }
    await component.save();

    res.status(201).json({ version: newVersion });
  } catch (err) {
    if (err instanceof z.ZodError) {
      res.status(400).json({ error: 'Validation error', details: err.errors });
      return;
    }
    res.status(500).json({ error: 'Failed to publish version' });
  }
});

router.get('/:id/versions', optionalAuth, async (req: AuthRequest, res: Response) => {
  try {
    const component = await Component.findById(req.params.id).select('versions version latestVersion');
    if (!component) {
      res.status(404).json({ error: 'Component not found' });
      return;
    }

    res.json({
      versions: component.versions.map((v) => ({
        version: v.version,
        createdAt: v.createdAt,
        manifest: v.manifest,
        dependencies: v.dependencies,
        testResults: v.testResults,
      })),
      latestVersion: component.latestVersion,
    });
  } catch {
    res.status(500).json({ error: 'Failed to fetch versions' });
  }
});

router.get('/:id/versions/:version', optionalAuth, async (req: AuthRequest, res: Response) => {
  try {
    const component = await Component.findById(req.params.id);
    if (!component) {
      res.status(404).json({ error: 'Component not found' });
      return;
    }

    const version = component.versions.find((v) => v.version === req.params.version);
    if (!version) {
      res.status(404).json({ error: 'Version not found' });
      return;
    }

    res.json({ version });
  } catch {
    res.status(500).json({ error: 'Failed to fetch version' });
  }
});

router.post('/:id/download', async (req: AuthRequest, res: Response) => {
  try {
    const component = await Component.findByIdAndUpdate(
      req.params.id,
      { $inc: { downloads: 1 } },
      { new: true }
    );
    if (!component) {
      res.status(404).json({ error: 'Component not found' });
      return;
    }
    res.json({ downloads: component.downloads });
  } catch {
    res.status(500).json({ error: 'Failed to record download' });
  }
});

export default router;
