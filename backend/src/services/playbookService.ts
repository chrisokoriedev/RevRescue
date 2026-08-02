import { v4 as uuidv4 } from 'uuid';

export interface PlaybookVariant {
  id: string;
  name: string;
  scenario: string;
  prompt_template: string;
  weight: number; // For A/B testing probability distribution (0-100)
  active: boolean;
}

class PlaybookService {
  private playbooks: PlaybookVariant[] = [
    {
      id: uuidv4(),
      name: 'Default Empathy Variant',
      scenario: 'payment_failed',
      prompt_template: 'Hi {customerName}, I noticed your recent payment for the {planName} plan failed. I just wanted to reach out personally to make sure everything is okay and see if you needed any help updating your card.',
      weight: 100,
      active: true
    }
  ];

  async getAllPlaybooks(): Promise<PlaybookVariant[]> {
    return this.playbooks;
  }

  async getPlaybook(id: string): Promise<PlaybookVariant | undefined> {
    return this.playbooks.find(p => p.id === id);
  }

  async createPlaybook(data: Partial<PlaybookVariant>): Promise<PlaybookVariant> {
    const playbook: PlaybookVariant = {
      id: uuidv4(),
      name: data.name || 'New Variant',
      scenario: data.scenario || 'payment_failed',
      prompt_template: data.prompt_template || '',
      weight: data.weight ?? 50,
      active: data.active ?? true
    };
    this.playbooks.push(playbook);
    return playbook;
  }

  async updatePlaybook(id: string, data: Partial<PlaybookVariant>): Promise<PlaybookVariant | null> {
    const idx = this.playbooks.findIndex(p => p.id === id);
    if (idx === -1) return null;
    this.playbooks[idx] = { ...this.playbooks[idx], ...data };
    return this.playbooks[idx];
  }

  async deletePlaybook(id: string): Promise<boolean> {
    const initialLength = this.playbooks.length;
    this.playbooks = this.playbooks.filter(p => p.id !== id);
    return this.playbooks.length < initialLength;
  }

  // A/B Testing Selection Logic
  async selectActivePlaybookVariant(scenario: string): Promise<PlaybookVariant | null> {
    const activeVariants = this.playbooks.filter(p => p.scenario === scenario && p.active);
    if (activeVariants.length === 0) return null;
    if (activeVariants.length === 1) return activeVariants[0];

    // Weighted random selection for A/B test
    const totalWeight = activeVariants.reduce((sum, v) => sum + v.weight, 0);
    let random = Math.random() * totalWeight;
    
    for (const variant of activeVariants) {
      if (random < variant.weight) {
        return variant;
      }
      random -= variant.weight;
    }
    
    return activeVariants[0];
  }
}

export const playbookService = new PlaybookService();
