const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
require('dotenv').config();

// Routers (declare each only once)
const projectRouter = require('./Route/ProjectRoute');
const signupRouter = require('./Route/SignupRoutes');
const loginRouter = require('./Route/LoginRoutes');
const userRouter = require('./Route/UserRoutes');
const messageRouter = require('./Route/MessageRoute');
const serviceRouter = require('./Route/ServiceRoute');
const financeRouter = require('./Route/FinanceRoutes');
const clientFinanceRouter = require('./Route/ClientFinanceRoutes');
const roleRouter = require('./Route/RoleRoutes');
const roleOpsRouter = require('./Route/RoleOpsRoutes');
const profileRouter = require('./Route/ProfileRoutes');
const inventoryRouter = require('./Route/inventoryItemRoute');
const buyerInventoryRouter = require('./Route/BuyerInventoryRoute');
const projectAssignmentRouter = require('./Route/ProjectAssignmentRoutes');
const documentRouter = require('./Route/DocumentRoute');
const passwordRouter = require('./Route/PasswordRoutes');
// Member 4: Progress Reports & Reporting/Analytics routes
const integrationRouter = require('./Route/IntegrationRoute');
const progressReportRouter = require('./Route/ProgressReportRoutes');
const progressPhotoRouter = require('./Route/ProgressPhotoRoutes');
const weeklyReportRouter = require('./Route/WeeklyReportRoutes');
const progressEngineRouter = require('./Route/ProgressEngineRoutes');
const analyticsRouter = require('./Route/AnalyticsRoutes');
const reportPdfRouter = require('./Route/ReportPdfRoutes');
const progressDocsRouter = require('./Route/ProgressDocsRoute');
const { seedProgressModuleData } = require('./services/seedProgressData');

const app = express();

// Middleware
app.use(express.json({ limit: '10mb' }));
app.use(cors());
// Static for uploaded images and documents (serve both Backend/uploads and workspace uploads)
const path = require('path');
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));
app.use('/uploads', express.static(path.join(process.cwd(), 'uploads')));

// Health endpoint
app.get('/health', (req, res) => {
  res.status(200).json({ status: 'ok', uptime: process.uptime() });
});

// Routes
app.use('/projects', projectRouter);
app.use('/signup', signupRouter);
app.use('/login', loginRouter);
app.use('/users', userRouter);
app.use('/messages', messageRouter);
app.use('/services', serviceRouter);
app.use('/finances', financeRouter);
app.use('/client-finance', clientFinanceRouter);
app.use('/role', roleRouter);
app.use('/role-ops', roleOpsRouter);
app.use('/profile', profileRouter);
app.use('/inventory', inventoryRouter);
app.use('/buyer-inventory', buyerInventoryRouter);
app.use('/project-assign', projectAssignmentRouter);
// Document uploads (file routes)
app.use('/', documentRouter);
// Password reset endpoints
app.use('/password', passwordRouter);
// Member 4: Integration, Progress Reports, Analytics & API Docs
app.use('/api/integration', integrationRouter);
app.use('/api/progress-reports', progressReportRouter);
app.use('/api/progress-photos', progressPhotoRouter);
app.use('/api/weekly-reports', weeklyReportRouter);
app.use('/api/progress-engine', progressEngineRouter);
app.use('/api/analytics', analyticsRouter);
app.use('/api', reportPdfRouter);
app.use('/api', progressDocsRouter);

// Database and server (BACKEND_PORT avoids clashing with React's PORT=3000 in shell/.env)
const PORT = Number(process.env.BACKEND_PORT) || 5000;
const MONGODB_URI =
  process.env.MONGODB_URI ||
  'mongodb+srv://Admin:1jRinOK59GDesfiB@cluster0.pmkuy4i.mongodb.net/construct-manage?retryWrites=true&w=majority';

// Start server first so it stays alive and available for dev requests
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});

// Resilient MongoDB connection with automatic retry
let retryTimer = null;
const connectDB = async () => {
  try {
    await mongoose.connect(MONGODB_URI, {
      serverSelectionTimeoutMS: 5000, // Fail fast (5s) instead of hanging 30s
    });
    console.log('Connected to MongoDB successfully');
    const seedResult = await seedProgressModuleData();
    if (seedResult?.seeded) {
      console.log(
        `Seeded Member 4 demo data (${seedResult.dailyReportsCount} daily reports, ${seedResult.weeklyReportsCount} weekly reports)`
      );
    }
    if (retryTimer) {
      clearTimeout(retryTimer);
      retryTimer = null;
    }
  } catch (err) {
    console.error('----------------------------------------------------');
    console.error('MongoDB Connection Error:', err.message);
    if (err.message.includes('querySrv ENOTFOUND')) {
      console.error('\n[TROUBLESHOOTING GUIDE for querySrv ENOTFOUND]:');
      console.error('1. DNS SRV Issue: Your ISP/Wi-Fi DNS cannot resolve MongoDB Atlas SRV.');
      console.error('   -> Fix: Change your Windows network DNS to Google DNS (8.8.8.8 and 8.8.4.4) or Cloudflare (1.1.1.1).');
      console.error('2. Atlas Cluster Status:');
      console.error('   -> Check cloud.mongodb.com to verify if cluster0 is paused or was deleted.');
      console.error('3. Local MongoDB / Alternate URI in Backend/.env:');
      console.error('   -> Set MONGODB_URI=mongodb://127.0.0.1:27017/construct-manage in Backend/.env');
    }
    console.error('Retrying MongoDB connection in 15 seconds...');
    console.error('----------------------------------------------------');
    retryTimer = setTimeout(connectDB, 15000);
  }
};

connectDB();
