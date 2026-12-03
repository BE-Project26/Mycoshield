import { Router } from 'express';
import { CATEGORY_NAMES } from '../constants/categories.js';
import { requireAuth } from '../middleware/auth.js';
import { Screening } from '../models/Screening.js';
import { ScreeningHistory } from '../models/ScreeningHistory.js';
import { checkInferenceServiceHealth } from '../services/inferenceClient.js';

const router = Router();
router.use(requireAuth);

router.get('/stats', async (req, res) => {
  const userId = req.user._id;
  const since = new Date();
  since.setHours(0, 0, 0, 0);
  since.setDate(since.getDate() - 13);

  const [statusAgg, categoryAgg, trendAgg, recentScreenings, recentHistory, aiStatus] = await Promise.all([
    Screening.aggregate([
      { $match: { user: userId } },
      { $group: { _id: '$healthStatus', count: { $sum: 1 } } }
    ]),
    Screening.aggregate([
      { $match: { user: userId } },
      { $group: { _id: '$predictedClass', count: { $sum: 1 } } }
    ]),
    Screening.aggregate([
      { $match: { user: userId, createdAt: { $gte: since } } },
      {
        $group: {
          _id: {
            day: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
            status: '$healthStatus'
          },
          count: { $sum: 1 }
        }
      }
    ]),
    Screening.find({ user: userId }).sort({ createdAt: -1 }).limit(5),
    ScreeningHistory.find({ user: userId }).sort({ createdAt: -1 }).limit(8),
    checkInferenceServiceHealth()
  ]);

  const statusMap = Object.fromEntries(statusAgg.map((x) => [x._id, x.count]));
  const healthyCount = statusMap.healthy || 0;
  const contaminationCount = statusMap.contaminated || 0;
  const attentionCount = (statusMap.attention || 0) + (statusMap.uncertain || 0);
  const totalScreenings = healthyCount + contaminationCount + attentionCount;

  const categoryMap = Object.fromEntries(categoryAgg.map((x) => [x._id, x.count]));
  const categoryBreakdown = CATEGORY_NAMES.map((name) => ({
    category: name,
    count: categoryMap[name] || 0
  }));

  const trendMap = new Map();
  for (const row of trendAgg) {
    const key = row._id.day;
    if (!trendMap.has(key)) trendMap.set(key, { healthy: 0, attention: 0, contaminated: 0 });
    const entry = trendMap.get(key);
    if (row._id.status === 'healthy') entry.healthy += row.count;
    else if (row._id.status === 'contaminated') entry.contaminated += row.count;
    else entry.attention += row.count;
  }

  const dailyTrend = Array.from({ length: 14 }, (_, i) => {
    const d = new Date(since);
    d.setDate(since.getDate() + i);
    const isoDay = d.toISOString().slice(0, 10);
    const counts = trendMap.get(isoDay) || { healthy: 0, attention: 0, contaminated: 0 };
    return {
      date: isoDay,
      label: d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' }),
      ...counts
    };
  });

  return res.json({
    totalScreenings,
    healthyCount,
    contaminationCount,
    attentionCount,
    healthyRate: totalScreenings ? Math.round((healthyCount / totalScreenings) * 1000) / 10 : 0,
    categoryBreakdown,
    dailyTrend,
    recentScreenings: recentScreenings.map((s) => s.toDTO()),
    recentActivity: recentHistory.map((h) => ({
      id: String(h._id),
      screeningCode: h.screeningCode,
      action: h.action,
      predictedClass: h.predictedClass,
      confidence: h.confidence,
      healthStatus: h.healthStatus,
      batch: h.batch,
      createdAt: h.createdAt.toISOString()
    })),
    aiStatus
  });
});

export default router;
