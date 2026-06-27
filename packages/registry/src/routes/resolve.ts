import { Router, Response } from 'express';
import { Component } from '../models/Component';
import { authenticate, AuthRequest } from '../middleware/auth';

const router = Router();

router.get('/:owner/:name', async (req: AuthRequest, res: Response) => {
  try {
    const { owner, name } = req.params;
    const component = await Component.findOne({ name })
      .populate({
        path: 'owner',
        match: { username: owner },
        select: 'username displayName avatarUrl',
      })
      .select('-versions.files.content');

    if (!component || !component.owner) {
      res.status(404).json({ error: 'Component not found' });
      return;
    }

    res.json({ component });
  } catch {
    res.status(500).json({ error: 'Failed to resolve component' });
  }
});

router.get('/:owner/:name/:version', async (req: AuthRequest, res: Response) => {
  try {
    const { owner, name, version } = req.params;
    const component = await Component.findOne({ name }).populate({
      path: 'owner',
      match: { username: owner },
      select: 'username displayName',
    });

    if (!component || !component.owner) {
      res.status(404).json({ error: 'Component not found' });
      return;
    }

    const ver = component.versions.find((v) => v.version === version);
    if (!ver) {
      res.status(404).json({ error: 'Version not found' });
      return;
    }

    res.json({ component: { ...component.toObject(), versions: [ver] } });
  } catch {
    res.status(500).json({ error: 'Failed to resolve component version' });
  }
});

export default router;
