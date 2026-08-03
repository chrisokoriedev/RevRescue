import { Request, Response } from 'express';
import { playbookService } from '../services/playbookService.js';
import { asyncErrorWrapper, AppError } from '../middleware/errorHandler.js';

export const getPlaybooks = asyncErrorWrapper(async (req: Request, res: Response) => {
  const playbooks = await playbookService.getAllPlaybooks();
  res.json(playbooks);
});

export const getPlaybook = asyncErrorWrapper(async (req: Request, res: Response) => {
  const playbook = await playbookService.getPlaybook(req.params.id as string);
  if (!playbook) throw new AppError('Playbook not found', 404);
  res.json(playbook);
});

export const createPlaybook = asyncErrorWrapper(async (req: Request, res: Response) => {
  const newPlaybook = await playbookService.createPlaybook(req.body);
  res.status(201).json(newPlaybook);
});

export const updatePlaybook = asyncErrorWrapper(async (req: Request, res: Response) => {
  const updatedPlaybook = await playbookService.updatePlaybook(req.params.id as string, req.body);
  res.json(updatedPlaybook);
});

export const deletePlaybook = asyncErrorWrapper(async (req: Request, res: Response) => {
  await playbookService.deletePlaybook(req.params.id as string);
  res.json({ success: true });
});
