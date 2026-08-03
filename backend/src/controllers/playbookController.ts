import { Request, Response } from 'express';
import { playbookService } from '../services/playbookService.js';
import { asyncErrorWrapper, AppError } from '../middleware/errorHandler.js';

export const getPlaybooks = asyncErrorWrapper(async (req: Request, res: Response) => {
  const playbooks = await playbookService.getAllPlaybooks();
  res.status(200).json({ code: 200, data: playbooks, error: null });
});

export const getPlaybook = asyncErrorWrapper(async (req: Request, res: Response) => {
  const playbook = await playbookService.getPlaybook(req.params.id as string);
  if (!playbook) throw new AppError('Playbook not found', 404);
  res.status(200).json({ code: 200, data: playbook, error: null });
});

export const createPlaybook = asyncErrorWrapper(async (req: Request, res: Response) => {
  const newPlaybook = await playbookService.createPlaybook(req.body);
  res.status(201).json({ code: 201, data: newPlaybook, error: null });
});

export const updatePlaybook = asyncErrorWrapper(async (req: Request, res: Response) => {
  const updatedPlaybook = await playbookService.updatePlaybook(req.params.id as string, req.body);
  res.status(200).json({ code: 200, data: updatedPlaybook, error: null });
});

export const deletePlaybook = asyncErrorWrapper(async (req: Request, res: Response) => {
  await playbookService.deletePlaybook(req.params.id as string);
  res.status(200).json({ code: 200, data: { success: true }, error: null });
});
