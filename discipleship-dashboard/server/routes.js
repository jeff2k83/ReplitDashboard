const express = require('express');
const router = express.Router();
const { getDashboardData, calculateStats } = require('./sheets');

// Cache for performance (refresh every 2 minutes)
let cache = {
  data: null,
  stats: null,
  timestamp: null
};
const CACHE_DURATION = 2 * 60 * 1000; // 2 minutes

async function getCachedData() {
  const now = Date.now();
  if (cache.data && cache.timestamp && (now - cache.timestamp) < CACHE_DURATION) {
    console.log('📦 Using cached data');
    return { data: cache.data, stats: cache.stats };
  }
  
  console.log('🔄 Refreshing data from Google Sheets...');
  const data = await getDashboardData();
  const stats = calculateStats(data);
  
  cache = {
    data,
    stats,
    timestamp: now
  };
  
  return { data, stats };
}

// Get all dashboard data
router.get('/dashboard', async (req, res) => {
  try {
    const { data, stats } = await getCachedData();
    
    res.json({
      success: true,
      data: {
        raw: data,
        stats: stats
      },
      cached: cache.timestamp ? (Date.now() - cache.timestamp) < CACHE_DURATION : false,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error('Dashboard error:', error);
    res.status(500).json({
      success: false,
      error: error.message,
      hint: 'Check your Google API credentials in Replit Secrets'
    });
  }
});

// Get overview stats only
router.get('/stats', async (req, res) => {
  try {
    const { stats } = await getCachedData();
    
    res.json({
      success: true,
      stats: stats,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// Get students data
router.get('/students', async (req, res) => {
  try {
    const { data } = await getCachedData();
    res.json({
      success: true,
      students: data.students,
      count: data.students.length
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// Get leaders data
router.get('/leaders', async (req, res) => {
  try {
    const { data, stats } = await getCachedData();
    res.json({
      success: true,
      leaders: data.leaders,
      stats: stats.leaders,
      count: data.leaders.length
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// Get attendance data
router.get('/attendance', async (req, res) => {
  try {
    const { data, stats } = await getCachedData();
    res.json({
      success: true,
      attendance: data.attendance,
      stats: stats.attendance
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// Get assignments data
router.get('/assignments', async (req, res) => {
  try {
    const { data, stats } = await getCachedData();
    res.json({
      success: true,
      assignments: data.assignments,
      stats: stats.homework
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// Get assignment scores
router.get('/scores', async (req, res) => {
  try {
    const { data, stats } = await getCachedData();
    res.json({
      success: true,
      scores: data.assignmentScores,
      stats: stats.scores
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// Get follow-up needed
router.get('/followup', async (req, res) => {
  try {
    const { stats } = await getCachedData();
    res.json({
      success: true,
      followUp: stats.followUp
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// Force refresh cache
router.post('/refresh', async (req, res) => {
  try {
    cache = { data: null, stats: null, timestamp: null };
    const { data, stats } = await getCachedData();
    res.json({
      success: true,
      message: 'Cache refreshed',
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

module.exports = router;
