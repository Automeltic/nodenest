import { Router, Response } from 'express';
import { Component } from '../models/Component';
import { optionalAuth, AuthRequest } from '../middleware/auth';

const router = Router();

router.get('/search', optionalAuth, async (req: AuthRequest, res: Response) => {
  try {
    const { q, framework, tags, page = '1', limit = '20' } = req.query as Record<string, string>;

    const query: Record<string, unknown> = { isPublic: true };

    if (q) {
      query.$text = { $search: q };
    }
    if (framework) {
      query.framework = framework;
    }
    if (tags) {
      query.tags = { $in: tags.split(',') };
    }

    const skip = (parseInt(page, 10) - 1) * parseInt(limit, 10);
    const components = await Component.find(query)
      .sort({ downloads: -1, stars: -1 })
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
    res.status(500).json({ error: 'Search failed' });
  }
});

router.get('/popular', async (_req: AuthRequest, res: Response) => {
  try {
    const components = await Component.find({ isPublic: true })
      .sort({ downloads: -1 })
      .limit(20)
      .populate('owner', 'username displayName')
      .select('-versions.files.content');

    res.json({ components });
  } catch {
    res.status(500).json({ error: 'Failed to fetch popular components' });
  }
});

router.get('/frameworks', async (_req: AuthRequest, res: Response) => {
  try {
    const frameworks = await Component.distinct('framework', { isPublic: true });
    const counts = await Promise.all(
      frameworks.map(async (fw) => ({
        framework: fw,
        count: await Component.countDocuments({ framework: fw, isPublic: true }),
      }))
    );
    res.json({ frameworks: counts });
  } catch {
    res.status(500).json({ error: 'Failed to fetch frameworks' });
  }
});

export default router;
