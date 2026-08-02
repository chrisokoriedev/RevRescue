import { Request, Response } from 'express';
import { playbookService } from '../services/playbookService.js';

export const getPlaybooks = async (req: Request, res: Response) => {
  try {
    const playbooks = await playbookService.getAllPlaybooks();
    res.json(playbooks);
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
};

export const getPlaybook = async (req: Request, res: Response) => {
  try {
    const playbook = await playbookService.getPlaybook(req.params.id as string);
    if (!playbook) return res.status(404).json({ error: 'Playbook not found' });
    res.json(playbook);
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
};

export const createPlaybook = async (req: Request, res: Response) => {
  try {
    const newPlaybook = await playbookService.createPlaybook(req.body);
    res.status(201).json(newPlaybook);
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
};

export const updatePlaybook = async (req: Request, res: Response) => {
  try {
    const updatedPlaybook = await playbookService.updatePlaybook(req.params.id as string, req.body);
    res.json(updatedPlaybook);
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
};

export const deletePlaybook = async (req: Request, res: Response) => {
  try {
    await playbookService.deletePlaybook(req.params.id as string);
    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
};
