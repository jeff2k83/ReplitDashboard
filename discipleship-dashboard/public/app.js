/**
 * Discipleship Dashboard Application
 * Wednesday Night Discipleship
 */

class DiscipleshipDashboard {
  constructor() {
    this.data = null;
    this.charts = {};
    this.init();
  }

  async init() {
    console.log('🙏 Initializing Discipleship Dashboard...');
    await this.loadData();
    this.setupEventListeners();
    this.startAutoRefresh();
  }

  setupEventListeners() {
    document.getElementById('refreshBtn').addEventListener('click', () => {
      this.refreshData();
    });
  }

  startAutoRefresh() {
    // Refresh every 5 minutes
    setInterval(() => this.loadData(true), 5 * 60 * 1000);
  }

  async refreshData() {
    const btn = document.getElementById('refreshBtn');
    const icon = btn.querySelector('i');
    
    btn.disabled = true;
    icon.classList.add('fa-spin');
    
    await this.loadData();
    
    btn.disabled = false;
    icon.classList.remove('fa-spin');
  }

  async loadData(silent = false) {
    const overlay = document.getElementById('loadingOverlay');
    const errorDiv = document.getElementById('errorMessage');
    
    if (!silent) {
      overlay.classList.remove('hidden');
    }
    errorDiv.style.display = 'none';
    
    try {
      const response = await fetch('/api/dashboard');
      const result = await response.json();
      
      if (result.success) {
        this.data = result.data;
        this.updateDashboard();
        this.updateLastUpdated();
        console.log('✅ Dashboard updated successfully');
      } else {
        throw new Error(result.error || 'Failed to load data');
      }
    } catch (error) {
      console.error('❌ Error:', error);
      this.showError(error.message);
    } finally {
      overlay.classList.add('hidden');
    }
  }

  showError(message) {
    const errorDiv = document.getElementById('errorMessage');
    const errorText = document.getElementById('errorText');
    errorText.textContent = message;
    errorDiv.style.display = 'flex';
  }

  updateLastUpdated() {
    const now = new Date();
    const timeStr = now.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit'
    });
    document.getElementById('lastUpdated').textContent = `Last updated: ${timeStr}`;
  }

  updateDashboard() {
    if (!this.data || !this.data.stats) return;
    
    const stats = this.data.stats;
    
    // Update overview cards
    this.updateOverviewCards(stats.overview);
    
    // Update charts
    this.updateCharts(stats);
    
    // Update tables
    this.updateFollowUpTable(stats.followUp);
    this.updateScoresTable(this.data.raw.assignmentScores);
    this.updateLeadersGrid(stats.leaders);
  }

  updateOverviewCards(overview) {
    // Animate number updates
    this.animateNumber('totalStudents', overview.totalStudents);
    this.animateNumber('totalLeaders', overview.totalLeaders);
    
    document.getElementById('attendanceRate').textContent = `${overview.attendanceRate}%`;
    document.getElementById('homeworkRate').textContent = `${overview.homeworkRate}%`;
    document.getElementById('avgScore').textContent = overview.avgScore || '--';
    document.getElementById('followUpCount').textContent = 
      this.data.stats.followUp?.count || 0;
    
    // Update student detail
    document.getElementById('studentDetail').textContent = 
      `SOR: ${overview.sorStudents} | DOR: ${overview.dorStudents}`;
    
    // Update progress bars with animation
    setTimeout(() => {
      document.getElementById('attendanceProgress').style.width = `${overview.attendanceRate}%`;
      document.getElementById('homeworkProgress').style.width = `${overview.homeworkRate}%`;
    }, 100);
  }

  animateNumber(elementId, targetValue) {
    const element = document.getElementById(elementId);
    const startValue = parseInt(element.textContent) || 0;
    const duration = 500;
    const startTime = performance.now();
    
    const animate = (currentTime) => {
      const elapsed = currentTime - startTime;
      const progress = Math.min(elapsed / duration, 1);
      
      const currentValue = Math.round(startValue + (targetValue - startValue) * progress);
      element.textContent = currentValue;
      
      if (progress < 1) {
        requestAnimationFrame(animate);
      }
    };
    
    requestAnimationFrame(animate);
  }

  updateCharts(stats) {
    this.createAttendanceChart(stats.attendance.weekly);
    this.createHomeworkChart(stats.homework.weekly);
    this.createGroupChart(stats.overview);
    this.createLeaderLoadChart(stats.leaders);
  }

  createAttendanceChart(weeklyData) {
    const ctx = document.getElementById('attendanceChart').getContext('2d');
    
    if (this.charts.attendance) {
      this.charts.attendance.destroy();
    }

    const weeks = Object.keys(weeklyData).sort((a, b) => {
      const numA = parseInt(a.replace(/\D/g, '')) || 0;
      const numB = parseInt(b.replace(/\D/g, '')) || 0;
      return numA - numB;
    });
    
    const yesData = weeks.map(w => weeklyData[w].yes);
    const noData = weeks.map(w => weeklyData[w].no);

    this.charts.attendance = new Chart(ctx, {
      type: 'bar',
      data: {
        labels: weeks,
        datasets: [
          {
            label: 'Attending',
            data: yesData,
            backgroundColor: 'rgba(39, 174, 96, 0.8)',
            borderColor: 'rgba(39, 174, 96, 1)',
            borderWidth: 1,
            borderRadius: 6,
            borderSkipped: false
          },
          {
            label: 'Absent',
            data: noData,
            backgroundColor: 'rgba(231, 76, 60, 0.8)',
            borderColor: 'rgba(231, 76, 60, 1)',
            borderWidth: 1,
            borderRadius: 6,
            borderSkipped: false
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: true,
        plugins: {
          legend: {
            position: 'top',
            labels: {
              usePointStyle: true,
              padding: 20
            }
          }
        },
        scales: {
          y: {
            beginAtZero: true,
            ticks: {
              stepSize: 1
            },
            grid: {
              color: 'rgba(0, 0, 0, 0.05)'
            }
          },
          x: {
            grid: {
              display: false
            }
          }
        }
      }
    });
  }

  createHomeworkChart(weeklyData) {
    const ctx = document.getElementById('homeworkChart').getContext('2d');
    
    if (this.charts.homework) {
      this.charts.homework.destroy();
    }

    const weeks = Object.keys(weeklyData).sort((a, b) => {
      const numA = parseInt(a.replace(/\D/g, '')) || 0;
      const numB = parseInt(b.replace(/\D/g, '')) || 0;
      return numA - numB;
    });
    
    const submittedData = weeks.map(w => weeklyData[w].submitted);
    const missingData = weeks.map(w => weeklyData[w].missing);

    this.charts.homework = new Chart(ctx, {
      type: 'bar',
      data: {
        labels: weeks,
        datasets: [
          {
            label: 'Submitted',
            data: submittedData,
            backgroundColor: 'rgba(52, 152, 219, 0.8)',
            borderColor: 'rgba(52, 152, 219, 1)',
            borderWidth: 1,
            borderRadius: 6,
            borderSkipped: false
          },
          {
            label: 'Missing',
            data: missingData,
            backgroundColor: 'rgba(243, 156, 18, 0.8)',
            borderColor: 'rgba(243, 156, 18, 1)',
            borderWidth: 1,
            borderRadius: 6,
            borderSkipped: false
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: true,
        plugins: {
          legend: {
            position: 'top',
            labels: {
              usePointStyle: true,
              padding: 20
            }
          }
        },
        scales: {
          y: {
            beginAtZero: true,
            ticks: {
              stepSize: 1
            },
            grid: {
              color: 'rgba(0, 0, 0, 0.05)'
            }
          },
          x: {
            grid: {
              display: false
            }
          }
        }
      }
    });
  }

  createGroupChart(overview) {
    const ctx = document.getElementById('groupChart').getContext('2d');
    
    if (this.charts.group) {
      this.charts.group.destroy();
    }

    this.charts.group = new Chart(ctx, {
      type: 'doughnut',
      data: {
        labels: ['Sons of Revival', 'Daughters of Revival'],
        datasets: [{
          data: [overview.sorStudents, overview.dorStudents],
          backgroundColor: [
            'rgba(52, 152, 219, 0.85)',
            'rgba(155, 89, 182, 0.85)'
          ],
          borderColor: [
            'rgba(52, 152, 219, 1)',
            'rgba(155, 89, 182, 1)'
          ],
          borderWidth: 2,
          hoverOffset: 10
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: true,
        cutout: '60%',
        plugins: {
          legend: {
            position: 'bottom',
            labels: {
              usePointStyle: true,
              padding: 20,
              font: {
                size: 12
              }
            }
          }
        }
      }
    });
  }

  createLeaderLoadChart(leaders) {
    const ctx = document.getElementById('leaderLoadChart').getContext('2d');
    
    if (this.charts.leaderLoad) {
      this.charts.leaderLoad.destroy();
    }

    // Filter out leaders with no name and sort by load
    const validLeaders = leaders
      .filter(l => l.name && l.name.trim())
      .sort((a, b) => b.load - a.load);
    
    const names = validLeaders.map(l => l.name);
    const loads = validLeaders.map(l => l.load);
    const colors = validLeaders.map(l => 
      l.group === 'SOR' ? 'rgba(52, 152, 219, 0.85)' : 'rgba(155, 89, 182, 0.85)'
    );
    const borderColors = validLeaders.map(l => 
      l.group === 'SOR' ? 'rgba(52, 152, 219, 1)' : 'rgba(155, 89, 182, 1)'
    );

    this.charts.leaderLoad = new Chart(ctx, {
      type: 'bar',
      data: {
        labels: names,
        datasets: [{
          label: 'Students Assigned',
          data: loads,
          backgroundColor: colors,
          borderColor: borderColors,
          borderWidth: 1,
          borderRadius: 6,
          borderSkipped: false
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: true,
        indexAxis: 'y',
        plugins: {
          legend: {
            display: false
          }
        },
        scales: {
          x: {
            beginAtZero: true,
            ticks: {
              stepSize: 1
            },
            grid: {
              color: 'rgba(0, 0, 0, 0.05)'
            }
          },
          y: {
            grid: {
              display: false
            }
          }
        }
      }
    });
  }

  updateFollowUpTable(followUp) {
    const tbody = document.querySelector('#followUpTable tbody');
    
    if (!followUp || !followUp.overdueAssignments || followUp.overdueAssignments.length === 0) {
      tbody.innerHTML = `
        <tr>
          <td colspan="6" class="success-message">
            <i class="fas fa-check-circle"></i>
            All students are up to date! 🎉
          </td>
        </tr>
      `;
      return;
    }

    tbody.innerHTML = followUp.overdueAssignments.map(a => `
      <tr>
        <td><strong>${this.escapeHtml(a['Student Name'] || '--')}</strong></td>
        <td>${this.escapeHtml(a['Email'] || '--')}</td>
        <td>${this.escapeHtml(a['Assignment Type'] || '--')}</td>
        <td><span class="group-badge badge-sor">${this.escapeHtml(a['Week'] || '--')}</span></td>
        <td>${this.formatDate(a['Due Date'])}</td>
        <td><span class="status-missing"><i class="fas fa-clock"></i> Overdue</span></td>
      </tr>
    `).join('');
  }

  updateScoresTable(scores) {
    const tbody = document.querySelector('#scoresTable tbody');
    
    if (!scores || scores.length === 0) {
      tbody.innerHTML = `
        <tr>
          <td colspan="9" class="loading-cell" style="color: #95a5a6;">
            <i class="fas fa-info-circle"></i> No scored assignments yet
          </td>
        </tr>
      `;
      return;
    }

    // Show most recent 10
    const recentScores = scores.slice(-10).reverse();

    tbody.innerHTML = recentScores.map(s => {
      const score = parseFloat(s['Score']) || 0;
      const scoreClass = score >= 8 ? 'score-high' : score >= 6 ? 'score-medium' : 'score-low';
      
      return `
        <tr>
          <td>${this.formatDate(s['Date'])}</td>
          <td><strong>${this.escapeHtml(s['Student Name'] || '--')}</strong></td>
          <td>${this.escapeHtml(s['Week'] || '--')}</td>
          <td>${this.escapeHtml(s['Assignment Type'] || '--')}</td>
          <td><span class="score-badge ${scoreClass}">${score}/10</span></td>
          <td>${this.renderRating(s['Scripture Alignment'])}</td>
          <td>${this.renderRating(s['Spirit Led'])}</td>
          <td>${this.renderRating(s['Shows Growth'])}</td>
          <td title="${this.escapeHtml(s['Feedback'] || '')}">${this.truncate(s['Feedback'], 40)}</td>
        </tr>
      `;
    }).join('');
  }

  updateLeadersGrid(leaders) {
    const grid = document.getElementById('leadersGrid');
    
    // Filter out leaders with no name
    const validLeaders = leaders.filter(l => l.name && l.name.trim());
    
    if (validLeaders.length === 0) {
      grid.innerHTML = `
        <div class="loading-cell" style="grid-column: 1 / -1;">
          <i class="fas fa-info-circle"></i> No leaders found
        </div>
      `;
      return;
    }

    grid.innerHTML = validLeaders.map(l => `
      <div class="leader-card">
        <h4><i class="fas fa-user"></i> ${this.escapeHtml(l.name)}</h4>
        <span class="group-badge badge-${(l.group || 'sor').toLowerCase()}">${l.group || '--'}</span>
        <div class="stat">
          <span><i class="fas fa-users"></i> Students Assigned</span>
          <span>${l.load || 0}</span>
        </div>
        <div class="stat">
          <span><i class="fas fa-envelope"></i> Email</span>
          <span>${this.truncate(l.email, 25) || '--'}</span>
        </div>
      </div>
    `).join('');
  }

  // Utility Functions
  escapeHtml(text) {
    if (!text) return '';
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }

  truncate(text, length) {
    if (!text) return '--';
    return text.length > length ? text.substring(0, length) + '...' : text;
  }

  formatDate(dateStr) {
    if (!dateStr) return '--';
    try {
      const date = new Date(dateStr);
      return date.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric'
      });
    } catch {
      return dateStr;
    }
  }

  renderRating(value) {
    if (!value) return '--';
    const rating = value.toLowerCase();
    if (rating === 'excellent' || rating === 'high' || rating === 'yes') {
      return '<span class="status-complete"><i class="fas fa-check-circle"></i></span>';
    } else if (rating === 'good' || rating === 'medium' || rating === 'partial') {
      return '<span class="status-pending"><i class="fas fa-minus-circle"></i></span>';
    } else if (rating === 'poor' || rating === 'low' || rating === 'no') {
      return '<span class="status-missing"><i class="fas fa-times-circle"></i></span>';
    }
    return this.escapeHtml(value);
  }
}

// Initialize dashboard when page loads
document.addEventListener('DOMContentLoaded', () => {
  console.log('📊 Starting Wednesday Night Discipleship Dashboard...');
  window.dashboard = new DiscipleshipDashboard();
});
