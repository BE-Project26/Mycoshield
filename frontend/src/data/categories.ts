import type { DetectionCategory, HealthStatus } from '../types';

export const DETECTION_CATEGORIES: {
  name: DetectionCategory;
  status: Exclude<HealthStatus, 'uncertain'>;
  description: string;
}[] = [
  {
    name: 'Healthy White',
    status: 'healthy',
    description: 'Uniform, bright white mycelium or clean fruiting bodies free of visual abnormalities.'
  },
  {
    name: 'Creamy / Off-White',
    status: 'attention',
    description: 'Mild cream tint caused by maturation, surface drying, or early stress worth monitoring.'
  },
  {
    name: 'Green Contamination',
    status: 'contaminated',
    description: 'Green sporulating patches typical of Trichoderma or competing green mold.'
  },
  {
    name: 'Pink Contamination',
    status: 'contaminated',
    description: 'Pink or salmon-orange colonization linked to Neurospora or competing biofilms.'
  },
  {
    name: 'Yellow Abnormality',
    status: 'attention',
    description: 'Amber metabolite pooling or yellow discoloration along cap edges or substrate.'
  },
  {
    name: 'Brown Blotch',
    status: 'attention',
    description: 'Darkened brown, sunken, or glossy blotches on caps consistent with bacterial blotch.'
  },
  {
    name: 'Possible Insect Infestation',
    status: 'contaminated',
    description: 'Surface pitting, tunneling, or dark debris suggestive of gnats, mites, or larvae.'
  },
  {
    name: 'No / Abnormal Growth',
    status: 'attention',
    description: 'Sparse colonization, stalled pinning, or severely deformed oyster clusters.'
  }
];
