import { Router, Response } from 'express';
import { Component } from '../models/Component';
import { authenticate, AuthRequest } from '../middleware/auth';

const router = Router();

router.post('/:id/star', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const component = await Component.findById(req.params.id);
    if (!component) {
      res.status(404).json({ error: 'Component not found' });
      return;
    }
    component.stars += 1;
    await component.save();
    res.json({ stars: component.stars });
  } catch {
    res.status(500).json({ error: 'Failed to star component' });
  }
});

router.post('/:id/unstar', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const component = await Component.findById(req.params.id);
    if (!component) {
      res.status(404).json({ error: 'Component not found' });
      return;
    }
    if (component.stars > 0) {
      component.stars -= 1;
      await component.save();
    }
    res.json({ stars: component.stars });
  } catch {
    res.status(500).json({ error: 'Failed to unstar component' });
  }
});

export default router;
