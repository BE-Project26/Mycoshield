export type DetectionCategory =
  | 'Healthy White'
  | 'Creamy / Off-White'
  | 'Green Contamination'
  | 'Pink Contamination'
  | 'Yellow Abnormality'
  | 'Brown Blotch'
  | 'Possible Insect Infestation'
  | 'No / Abnormal Growth';

export type HealthStatus = 'healthy' | 'attention' | 'contaminated' | 'uncertain';

export type UserRole = 'user' | 'admin';

export interface User {
  id: string;
  name: string;
  email: string;
  farm?: string;
  role: UserRole;
  isActive: boolean;
  createdAt?: string;
}

export interface ClassScore {
  label: string;
  value: number;
}

export interface Screening {
  id: string;
  code: string;
  batch: string;
  imageUrl: string;
  originalFilename?: string;
  predictedClass: DetectionCategory;
  confidence: number;
  healthStatus: HealthStatus;
  isLowConfidence: boolean;
  explanation: string;
  recommendations: string[];
  scores: ClassScore[];
  modelVersion: string;
  disclaimer: string;
  screenedAt: string;
  createdAt: string;
}

export interface AiServiceStatus {
  configured: boolean;
  reachable: boolean;
  modelLoaded: boolean;
  modelVersion?: string | null;
  reason?: string | null;
}

export interface DashboardStats {
  totalScreenings: number;
  healthyCount: number;
  contaminationCount: number;
  attentionCount: number;
  healthyRate: number;
  categoryBreakdown: { category: DetectionCategory; count: number }[];
  dailyTrend: { date: string; label: string; healthy: number; attention: number; contaminated: number }[];
  recentScreenings: Screening[];
  recentActivity: {
    id: string;
    screeningCode: string;
    action: 'screened' | 'deleted';
    predictedClass: string;
    confidence: number;
    healthStatus: HealthStatus;
    batch: string;
    createdAt: string;
  }[];
  aiStatus: AiServiceStatus;
}

export interface AdminUser extends User {
  screeningCount: number;
}

export interface AdminStats {
  totalUsers: number;
  activeUsers: number;
  adminCount: number;
  totalScreenings: number;
  healthyCount: number;
  contaminationCount: number;
  attentionCount: number;
  categoryBreakdown: { category: DetectionCategory; count: number }[];
}

export interface AdminScreening extends Screening {
  user: { id: string; name: string; email: string; farm?: string } | null;
}
