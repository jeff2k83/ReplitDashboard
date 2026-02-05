# 🙏 Wednesday Night Discipleship Dashboard

A beautiful, real-time dashboard for tracking discipleship program progress.

## Features

- 📊 **Overview Cards** - Total students, leaders, attendance rate, homework completion
- 📈 **Interactive Charts** - Weekly attendance trends, homework completion, group distribution
- 📋 **Follow-Up List** - Students needing attention with overdue assignments
- ⭐ **Assignment Scores** - AI-scored assignments with pastoral feedback
- 👥 **Leader Overview** - Load distribution and contact info

## Quick Start (Replit)

### Step 1: Import Project

1. Download this project as a ZIP
2. Go to [replit.com](https://replit.com)
3. Create a new Repl → Choose "Import from ZIP"
4. Upload the ZIP file

### Step 2: Configure Google Sheets API

1. Go to [Google Cloud Console](https://console.cloud.google.com)
2. Create a new project
3. Enable **Google Sheets API**
4. Create a **Service Account**:
   - Go to APIs & Services → Credentials
   - Create Credentials → Service Account
   - Download JSON key file

5. Share your Google Sheets with the service account email

### Step 3: Add Secrets in Replit

Click the 🔒 **Secrets** tab and add these from your JSON key:

| Key | Value |
|-----|-------|
| `GOOGLE_PROJECT_ID` | Your project ID |
| `GOOGLE_PRIVATE_KEY_ID` | Private key ID |
| `GOOGLE_PRIVATE_KEY` | The full private key (including -----BEGIN/END-----) |
| `GOOGLE_CLIENT_EMAIL` | Service account email |
| `GOOGLE_CLIENT_ID` | Client ID |

### Step 4: Run

Click the **Run** button!

## Google Sheets Structure

### Discipleship Leaders Sheet
- `SOR Leaders` - Male leaders
- `DOR Leaders` - Female leaders
- `Student Assignments` - Student-leader pairings
- `Attendance` - Attendance records
- `Assignments` - Homework tracking
- `Assignment Scores` - AI-scored assignments

### Student Tracking Sheet
- `Sons Of Revival` - Male students
- `Daughters Of Revival` - Female students

## API Endpoints

| Endpoint | Description |
|----------|-------------|
| `GET /api/dashboard` | Full dashboard data |
| `GET /api/stats` | Statistics only |
| `GET /api/students` | Student list |
| `GET /api/leaders` | Leader list |
| `GET /api/attendance` | Attendance data |
| `GET /api/assignments` | Assignment data |
| `GET /api/scores` | Assignment scores |
| `GET /api/followup` | Students needing follow-up |
| `POST /api/refresh` | Force cache refresh |

## Customization

### Change Sheet IDs

Edit `server/sheets.js`:

```javascript
const DISCIPLESHIP_LEADERS_SHEET = 'your-sheet-id-here';
const STUDENT_TRACKING_SHEET = 'your-sheet-id-here';
```

### Change Refresh Interval

Edit `public/app.js`:

```javascript
// Default: 5 minutes
setInterval(() => this.loadData(true), 5 * 60 * 1000);
```

## Troubleshooting

### "Error loading data"
- Check Google API credentials in Secrets
- Verify sheets are shared with service account

### Empty charts/tables
- Ensure sheet tab names match exactly
- Check data exists in Google Sheets

### Permission denied
- Share both sheets with service account email
- Give at least "Viewer" access

## Built With

- Node.js + Express
- Google Sheets API
- Chart.js
- Font Awesome

## License

MIT © Wednesday Night Discipleship

---

*"Therefore go and make disciples of all nations." — Matthew 28:19*
