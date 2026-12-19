const mongoose = require('mongoose');
const Build = require('../models/Build');

const finished = ['success', 'failed'];

const emptySummary = {
  total: 0,
  success: 0,
  failed: 0,
  successRate: null,
  avgDurationSeconds: null,
  lastStatus: null,
  lastBuildAt: null,
  recent: [],
};

function percent(success, failed) {
  const done = success + failed;
  return done === 0 ? null : Math.round((success / done) * 1000) / 10;
}

async function getPipelineStats(pipelineId) {
  const [result] = await Build.aggregate([
    { $match: { pipeline: new mongoose.Types.ObjectId(pipelineId) } },
    {
      $facet: {
        byStatus: [{ $group: { _id: '$status', count: { $sum: 1 } } }],
        duration: [
          { $match: { status: { $in: finished } } },
          { $group: { _id: null, average: { $avg: '$durationSeconds' } } },
        ],
        trend: [
          { $match: { status: { $in: finished } } },
          { $sort: { buildNumber: -1 } },
          { $limit: 20 },
          { $project: { _id: 0, buildNumber: 1, status: 1, durationSeconds: 1 } },
        ],
      },
    },
  ]);

  const counts = Object.fromEntries(result.byStatus.map((row) => [row._id, row.count]));
  const success = counts.success || 0;
  const failed = counts.failed || 0;
  const running = counts.running || 0;

  return {
    totalBuilds: success + failed + running,
    success,
    failed,
    running,
    successRate: percent(success, failed),
    avgDurationSeconds: result.duration.length ? Math.round(result.duration[0].average) : null,
    trend: result.trend.reverse(),
  };
}

async function getSummaries(pipelineIds) {
  const rows = await Build.aggregate([
    { $match: { pipeline: { $in: pipelineIds } } },
    { $sort: { buildNumber: 1 } },
    {
      $group: {
        _id: '$pipeline',
        total: { $sum: 1 },
        success: { $sum: { $cond: [{ $eq: ['$status', 'success'] }, 1, 0] } },
        failed: { $sum: { $cond: [{ $eq: ['$status', 'failed'] }, 1, 0] } },
        finishedDuration: {
          $sum: { $cond: [{ $in: ['$status', finished] }, '$durationSeconds', 0] },
        },
        lastStatus: { $last: '$status' },
        lastBuildAt: { $last: '$createdAt' },
        statuses: { $push: '$status' },
      },
    },
  ]);

  const summaries = new Map();
  for (const row of rows) {
    const done = row.success + row.failed;
    summaries.set(String(row._id), {
      total: row.total,
      success: row.success,
      failed: row.failed,
      successRate: percent(row.success, row.failed),
      avgDurationSeconds: done ? Math.round(row.finishedDuration / done) : null,
      lastStatus: row.lastStatus,
      lastBuildAt: row.lastBuildAt,
      recent: row.statuses.slice(-30),
    });
  }
  return summaries;
}

module.exports = { getPipelineStats, getSummaries, emptySummary };
