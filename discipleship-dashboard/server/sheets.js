const { google } = require('googleapis');

// Google Sheets Configuration
const SCOPES = ['https://www.googleapis.com/auth/spreadsheets.readonly'];

// Your Sheet IDs - UPDATE THESE IF DIFFERENT
const DISCIPLESHIP_LEADERS_SHEET = '1joor7kwrSVZbGxOkpzoXWivY0NXGSya9qUL9HvaD4IM';
const STUDENT_TRACKING_SHEET = '1eInFMsxiYOPwnautPx1uiEYDbYlvD4KkSHtVmLSbu6I';

// Initialize Google Sheets API
async function getAuthClient() {
  try {
    const auth = new google.auth.GoogleAuth({
      credentials: {
        type: 'service_account',
        project_id: process.env.GOOGLE_PROJECT_ID,
        private_key_id: process.env.GOOGLE_PRIVATE_KEY_ID,
        private_key: process.env.GOOGLE_PRIVATE_KEY?.replace(/\\n/g, '\n'),
        client_email: process.env.GOOGLE_CLIENT_EMAIL,
        client_id: process.env.GOOGLE_CLIENT_ID,
      },
      scopes: SCOPES,
    });
    return auth;
  } catch (error) {
    console.error('Auth error:', error.message);
    throw error;
  }
}

async function getSheets() {
  const auth = await getAuthClient();
  return google.sheets({ version: 'v4', auth });
}

// Read data from a sheet
async function readSheet(spreadsheetId, range) {
  try {
    const sheets = await getSheets();
    const response = await sheets.spreadsheets.values.get({
      spreadsheetId,
      range,
    });
    
    const rows = response.data.values;
    if (!rows || rows.length === 0) {
      console.log(`No data found in ${range}`);
      return [];
    }
    
    // Convert to objects using first row as headers
    const headers = rows[0];
    const data = rows.slice(1).map((row, index) => {
      const obj = { row_number: index + 2 };
      headers.forEach((header, i) => {
        obj[header] = row[i] || '';
      });
      return obj;
    });
    
    console.log(`✓ Read ${data.length} rows from ${range}`);
    return data;
  } catch (error) {
    console.error(`Error reading ${range}:`, error.message);
    return [];
  }
}

// Get all data for dashboard
async function getDashboardData() {
  console.log('\n📊 Loading dashboard data...');
  
  try {
    // Read all sheets in parallel
    const [
      sorStudents,
      dorStudents,
      sorLeaders,
      dorLeaders,
      studentAssignments,
      attendance,
      assignments,
      assignmentScores
    ] = await Promise.all([
      readSheet(STUDENT_TRACKING_SHEET, 'Sons Of Revival!A:F'),
      readSheet(STUDENT_TRACKING_SHEET, 'Daughters Of Revival!A:F'),
      readSheet(DISCIPLESHIP_LEADERS_SHEET, 'SOR Leaders!A:F'),
      readSheet(DISCIPLESHIP_LEADERS_SHEET, 'DOR Leaders!A:F'),
      readSheet(DISCIPLESHIP_LEADERS_SHEET, 'Student Assignments!A:G'),
      readSheet(DISCIPLESHIP_LEADERS_SHEET, 'Attendance!A:G'),
      readSheet(DISCIPLESHIP_LEADERS_SHEET, 'Assignments!A:I'),
      readSheet(DISCIPLESHIP_LEADERS_SHEET, 'Assignment Scores!A:K').catch(() => [])
    ]);

    // Combine students
    const allStudents = [
      ...sorStudents.map(s => ({ ...s, group: 'SOR' })),
      ...dorStudents.map(s => ({ ...s, group: 'DOR' }))
    ];

    // Combine leaders
    const allLeaders = [
      ...sorLeaders.map(l => ({ ...l, group: 'SOR' })),
      ...dorLeaders.map(l => ({ ...l, group: 'DOR' }))
    ];

    console.log('✓ Dashboard data loaded successfully\n');

    return {
      students: allStudents,
      leaders: allLeaders,
      studentAssignments,
      attendance,
      assignments,
      assignmentScores
    };
  } catch (error) {
    console.error('Error getting dashboard data:', error.message);
    throw error;
  }
}

// Calculate statistics
function calculateStats(data) {
  const { students, leaders, attendance, assignments, assignmentScores } = data;
  
  // Basic counts
  const totalStudents = students.length;
  const totalLeaders = leaders.length;
  const sorStudents = students.filter(s => s.group === 'SOR').length;
  const dorStudents = students.filter(s => s.group === 'DOR').length;
  
  // Attendance stats
  const attendanceYes = attendance.filter(a => 
    (a['Will you be attending?'] || a['Attending'] || '').toLowerCase() === 'yes'
  ).length;
  const attendanceNo = attendance.filter(a => 
    (a['Will you be attending?'] || a['Attending'] || '').toLowerCase() === 'no'
  ).length;
  const attendanceRate = attendance.length > 0 
    ? Math.round((attendanceYes / attendance.length) * 100) 
    : 0;
  
  // Homework stats
  const homeworkSubmitted = assignments.filter(a => 
    (a['Submitted'] || '').toLowerCase() === 'yes'
  ).length;
  const homeworkTotal = assignments.length;
  const homeworkRate = homeworkTotal > 0 
    ? Math.round((homeworkSubmitted / homeworkTotal) * 100) 
    : 0;
  
  // Assignment scores stats
  const scores = assignmentScores
    .map(s => parseFloat(s['Score']) || 0)
    .filter(s => s > 0);
  const avgScore = scores.length > 0 
    ? Math.round((scores.reduce((a, b) => a + b, 0) / scores.length) * 10) / 10 
    : 0;
  
  // Leader load
  const leaderLoad = leaders.map(l => ({
    name: l['Name'] || l['name'] || '',
    email: l['Email'] || l['email'] || '',
    load: parseInt(l['Current Load']) || 0,
    group: l.group
  }));
  
  // Weekly attendance breakdown
  const weeklyAttendance = {};
  attendance.forEach(a => {
    const week = a['Which week is this?'] || a['Week'] || 'Unknown';
    if (!weeklyAttendance[week]) {
      weeklyAttendance[week] = { yes: 0, no: 0, total: 0 };
    }
    weeklyAttendance[week].total++;
    const attending = (a['Will you be attending?'] || a['Attending'] || '').toLowerCase();
    if (attending === 'yes') {
      weeklyAttendance[week].yes++;
    } else if (attending === 'no') {
      weeklyAttendance[week].no++;
    }
  });
  
  // Weekly homework breakdown
  const weeklyHomework = {};
  assignments.forEach(a => {
    const week = a['Week'] || 'Unknown';
    if (!weeklyHomework[week]) {
      weeklyHomework[week] = { submitted: 0, missing: 0, total: 0 };
    }
    weeklyHomework[week].total++;
    if ((a['Submitted'] || '').toLowerCase() === 'yes') {
      weeklyHomework[week].submitted++;
    } else {
      weeklyHomework[week].missing++;
    }
  });
  
  // Students needing follow-up (overdue assignments)
  const today = new Date();
  const overdueAssignments = assignments.filter(a => {
    const submitted = (a['Submitted'] || '').toLowerCase();
    const dueDate = a['Due Date'] ? new Date(a['Due Date']) : null;
    return submitted === 'no' && dueDate && dueDate < today;
  });
  
  const studentsNeedingFollowUp = [...new Set(overdueAssignments.map(a => a['Email'] || a['email']))];
  
  return {
    overview: {
      totalStudents,
      totalLeaders,
      sorStudents,
      dorStudents,
      attendanceRate,
      homeworkRate,
      avgScore
    },
    attendance: {
      total: attendance.length,
      yes: attendanceYes,
      no: attendanceNo,
      rate: attendanceRate,
      weekly: weeklyAttendance
    },
    homework: {
      total: homeworkTotal,
      submitted: homeworkSubmitted,
      missing: homeworkTotal - homeworkSubmitted,
      rate: homeworkRate,
      weekly: weeklyHomework
    },
    leaders: leaderLoad,
    followUp: {
      count: studentsNeedingFollowUp.length,
      students: studentsNeedingFollowUp,
      overdueAssignments
    },
    scores: {
      average: avgScore,
      total: scores.length,
      recent: assignmentScores.slice(-10)
    }
  };
}

module.exports = {
  getDashboardData,
  calculateStats,
  readSheet,
  DISCIPLESHIP_LEADERS_SHEET,
  STUDENT_TRACKING_SHEET
};
