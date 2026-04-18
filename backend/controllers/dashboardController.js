const Lead     = require('../models/Lead');
const Property = require('../models/Property');
const Client   = require('../models/Client');
const Deal     = require('../models/Deal');
const User     = require('../models/User');
const Activity = require('../models/Activity');

// ─── GET /api/dashboard/stats ─────────────────────────────────────────────────
exports.getStats = async (req, res) => {
  try {
    const isAgent = req.user.role === 'agent';
    const agentMatch = isAgent ? { assignedAgent: req.user._id } : {};
    const dealMatch  = isAgent ? { agent: req.user._id } : {};

    const [
      totalLeads,
      totalProperties,
      totalClients,
      totalDeals,
      closedDeals,
      leadsByStatus,
      dealsByStage,
      revenueAgg,
      monthlyRevenue,
      recentLeads,
      recentActivities,
      totalAgents
    ] = await Promise.all([
      Lead.countDocuments(agentMatch),
      Property.countDocuments(),
      Client.countDocuments(isAgent ? { assignedAgent: req.user._id } : {}),
      Deal.countDocuments(dealMatch),
      Deal.countDocuments({ ...dealMatch, stage: 'Closed' }),

      // Lead status distribution
      Lead.aggregate([
        { $match: agentMatch },
        { $group: { _id: '$status', count: { $sum: 1 } } }
      ]),

      // Deal stage distribution
      Deal.aggregate([
        { $match: dealMatch },
        { $group: { _id: '$stage', count: { $sum: 1 }, totalValue: { $sum: '$value' } } }
      ]),

      // Total revenue
      Deal.aggregate([
        { $match: { ...dealMatch, stage: 'Closed' } },
        { $group: { _id: null, revenue: { $sum: '$value' }, commission: { $sum: '$commission' } } }
      ]),

      // Monthly revenue (last 6 months)
      Deal.aggregate([
        {
          $match: {
            ...dealMatch,
            stage: 'Closed',
            closedAt: { $gte: new Date(Date.now() - 180 * 24 * 60 * 60 * 1000) }
          }
        },
        {
          $group: {
            _id:     { month: { $month: '$closedAt' }, year: { $year: '$closedAt' } },
            revenue: { $sum: '$value' },
            count:   { $sum: 1 }
          }
        },
        { $sort: { '_id.year': 1, '_id.month': 1 } }
      ]),

      Lead.find(agentMatch).populate('assignedAgent', 'name').sort({ createdAt: -1 }).limit(5),
      Activity.find(isAgent ? { createdBy: req.user._id } : {})
        .populate('createdBy', 'name')
        .sort({ createdAt: -1 })
        .limit(8),
      User.countDocuments({ role: 'agent', isActive: true })
    ]);

    res.json({
      success: true,
      data: {
        totals: {
          leads:      totalLeads,
          properties: totalProperties,
          clients:    totalClients,
          deals:      totalDeals,
          closedDeals,
          agents:     totalAgents,
          revenue:    revenueAgg[0]?.revenue    || 0,
          commission: revenueAgg[0]?.commission || 0
        },
        leadsByStatus,
        dealsByStage,
        monthlyRevenue,
        recentLeads,
        recentActivities
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// ─── GET /api/dashboard/agent-performance ────────────────────────────────────
exports.getAgentPerformance = async (req, res) => {
  try {
    const agents = await User.find({ role: 'agent', isActive: true });

    const performance = await Promise.all(agents.map(async (agent) => {
      const [leadsCount, closedDeals, revAgg] = await Promise.all([
        Lead.countDocuments({ assignedAgent: agent._id }),
        Deal.countDocuments({ agent: agent._id, stage: 'Closed' }),
        Deal.aggregate([
          { $match: { agent: agent._id, stage: 'Closed' } },
          { $group: { _id: null, revenue: { $sum: '$value' }, commission: { $sum: '$commission' } } }
        ])
      ]);

      return {
        agent: { _id: agent._id, name: agent.name, email: agent.email },
        leadsCount,
        closedDeals,
        revenue:        revAgg[0]?.revenue    || 0,
        commission:     revAgg[0]?.commission || 0,
        conversionRate: leadsCount > 0
          ? ((closedDeals / leadsCount) * 100).toFixed(1)
          : '0.0'
      };
    }));

    performance.sort((a, b) => b.revenue - a.revenue);

    res.json({ success: true, data: performance });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};
