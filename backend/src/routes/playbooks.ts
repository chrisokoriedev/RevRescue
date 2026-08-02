import express from 'express';
import { 
  getPlaybooks, 
  getPlaybook, 
  createPlaybook, 
  updatePlaybook, 
  deletePlaybook 
} from '../controllers/playbookController.js';

const router = express.Router();

router.get('/', getPlaybooks);
router.get('/:id', getPlaybook);
router.post('/', createPlaybook);
router.put('/:id', updatePlaybook);
router.delete('/:id', deletePlaybook);

export default router;
