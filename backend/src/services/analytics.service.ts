import { env } from '../config/env';
import { AuditLog } from '../models/AuditLog';
import { ClickEvent } from '../models/ClickEvent';
import { Lead } from '../models/Lead';
import { SecurityEvent } from '../models/SecurityEvent';

interface TrafficCache {
  data: unknown;
  expiresAt: number;
}

const CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes

export class AnalyticsService {
  private trafficCache: TrafficCache | null = null;

  async getDashboardKpis() {
    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);

    const [leadFacets, topClicks, securitySummary, recentAuditLogs, totalLeads] = await Promise.all([
      Lead.aggregate([
        { $match: { createdAt: { $gte: thirtyDaysAgo } } },
        {
          $facet: {
            byStatus: [{ $group: { _id: '$pipelineStatus', count: { $sum: 1 } } }],
            byMarket: [{ $group: { _id: '$market', count: { $sum: 1 } } }],
            bySource: [
              { $group: { _id: '$source', count: { $sum: 1 } } },
              { $sort: { count: -1 } },
            ],
          },
        },
      ]),
      ClickEvent.aggregate([
        { $match: { createdAt: { $gte: thirtyDaysAgo } } },
        {
          $group: {
            _id: { eventType: '$eventType', targetId: '$targetId' },
            totalClicks: { $sum: 1 },
          },
        },
        { $sort: { totalClicks: -1 } },
        { $limit: 10 },
      ]),
      SecurityEvent.aggregate([
        { $match: { createdAt: { $gte: thirtyDaysAgo } } },
        { $group: { _id: '$eventType', count: { $sum: 1 } } },
      ]),
      AuditLog.find()
        .populate('actorId', 'name email role')
        .sort({ createdAt: -1 })
        .limit(10)
        .lean(),
      Lead.countDocuments(),
    ]);

    return {
      totalLeads,
      leads30d: leadFacets[0] ?? { byStatus: [], byMarket: [], bySource: [] },
      topClicks30d: topClicks,
      securitySummary30d: securitySummary,
      recentAuditLogs,
    };
  }

  async getTrafficStats(): Promise<{
    degraded: boolean;
    data: unknown;
    message?: string;
  }> {
    if (this.trafficCache && this.trafficCache.expiresAt > Date.now()) {
      return { degraded: false, data: this.trafficCache.data };
    }

    if (!env.ANALYTICS_API_URL || !env.ANALYTICS_API_TOKEN) {
      return {
        degraded: true,
        data: null,
        message: 'Traffic analytics provider is not configured',
      };
    }

    try {
      const response = await fetch(env.ANALYTICS_API_URL, {
        headers: {
          Authorization: `Bearer ${env.ANALYTICS_API_TOKEN}`,
          Accept: 'application/json',
        },
        signal: AbortSignal.timeout(4000),
      });

      if (!response.ok) {
        throw new Error(`Analytics API responded with ${response.status}`);
      }

      const data = await response.json();
      this.trafficCache = {
        data,
        expiresAt: Date.now() + CACHE_TTL_MS,
      };

      return { degraded: false, data };
    } catch {
      return {
        degraded: true,
        data: null,
        message: 'Traffic analytics temporarily unavailable',
      };
    }
  }
}

export const analyticsService = new AnalyticsService();
