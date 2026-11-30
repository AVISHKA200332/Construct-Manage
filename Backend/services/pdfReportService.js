/**
 * PDF Report Generation Service (Member 4)
 * ----------------------------------------
 * Generates formatted, multi-page PDF documents using PDFKit for:
 *  1. Daily Progress Report PDF
 *  2. Weekly Progress Report PDF
 *  3. Project Progress Summary PDF
 *
 * Includes company branding, project metadata, reporting period, completed &
 * pending tables, distinct progress charts, challenges/delays, site photos,
 * generation timestamp, and page numbers ("Page X of Y").
 */

const fs = require('fs');
const path = require('path');
const PDFDocument = require('pdfkit');

const NAVY = '#0B3954';
const ORANGE = '#F97316';
const SLATE_DARK = '#1E293B';
const SLATE_MUTED = '#64748B';
const BORDER_LIGHT = '#E2E8F0';
const BG_SOFT = '#F8FAFC';

function fmtDate(val) {
  if (!val) return 'N/A';
  const d = new Date(val);
  if (Number.isNaN(d.getTime())) return 'N/A';
  return d.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

function createDocBuffer(buildFn) {
  return new Promise(async (resolve, reject) => {
    try {
      const doc = new PDFDocument({
        size: 'A4',
        margin: 45,
        bufferPages: true,
      });
      const chunks = [];
      doc.on('data', (c) => chunks.push(c));
      doc.on('end', () => resolve(Buffer.concat(chunks)));
      doc.on('error', reject);

      await buildFn(doc);
      finalizePageNumbers(doc);
      doc.end();
    } catch (err) {
      reject(err);
    }
  });
}

function ensureSpace(doc, neededHeight = 80) {
  const bottomLimit = doc.page.height - doc.page.margins.bottom - 28;
  if (doc.y + neededHeight > bottomLimit) {
    doc.addPage();
    return true;
  }
  return false;
}

function drawHeader(doc, { reportTitle, subtitle, codeBadge, isSampleData }) {
  const pageW = doc.page.width;
  doc.save();
  doc.rect(0, 0, pageW, 82).fill(NAVY);
  doc.rect(0, 82, pageW, 4).fill(ORANGE);

  doc
    .fillColor('#FFFFFF')
    .font('Helvetica-Bold')
    .fontSize(18)
    .text('AD Construction — ConstructManage', 45, 22);

  doc
    .fillColor('#CBD5E1')
    .font('Helvetica')
    .fontSize(10)
    .text(reportTitle, 45, 46);

  if (subtitle) {
    doc.fontSize(8.5).text(subtitle, 45, 60);
  }

  if (codeBadge) {
    const badgeW = 140;
    const badgeX = pageW - 45 - badgeW;
    doc.roundedRect(badgeX, 24, badgeW, 24, 5).fill(ORANGE);
    doc
      .fillColor('#FFFFFF')
      .font('Helvetica-Bold')
      .fontSize(9.5)
      .text(codeBadge, badgeX, 31, { width: badgeW, align: 'center' });
  }

  if (isSampleData) {
    doc
      .fillColor('#FDBA74')
      .font('Helvetica-Bold')
      .fontSize(8)
      .text('DEMONSTRATION DATA', pageW - 185, 56, { width: 140, align: 'right' });
  }

  doc.restore();
  doc.y = 102;
}

function drawSectionHeading(doc, title) {
  ensureSpace(doc, 40);
  doc
    .fillColor(NAVY)
    .font('Helvetica-Bold')
    .fontSize(12)
    .text(title, 45, doc.y);
  const lineY = doc.y + 3;
  doc
    .moveTo(45, lineY)
    .lineTo(doc.page.width - 45, lineY)
    .lineWidth(1)
    .strokeColor(ORANGE)
    .stroke();
  doc.y = lineY + 8;
}

function drawKeyValueGrid(doc, pairs = []) {
  const colW = (doc.page.width - 90) / 2;
  for (let i = 0; i < pairs.length; i += 2) {
    ensureSpace(doc, 38);
    const startY = doc.y;
    const rowItems = [pairs[i], pairs[i + 1]].filter(Boolean);

    rowItems.forEach((item, idx) => {
      const x = 45 + idx * (colW + 10);
      doc
        .roundedRect(x, startY, colW - 5, 34, 4)
        .fillAndStroke(BG_SOFT, BORDER_LIGHT);
      doc
        .fillColor(SLATE_MUTED)
        .font('Helvetica')
        .fontSize(8)
        .text(String(item.label).toUpperCase(), x + 8, startY + 6, {
          width: colW - 20,
        });
      doc
        .fillColor(SLATE_DARK)
        .font('Helvetica-Bold')
        .fontSize(9.5)
        .text(String(item.value ?? 'N/A'), x + 8, startY + 18, {
          width: colW - 20,
          ellipsis: true,
        });
    });
    doc.y = startY + 42;
  }
}

function drawProgressChart(doc, title, bars = []) {
  if (!bars.length) return;
  drawSectionHeading(doc, title);
  const chartW = doc.page.width - 90;
  const labelW = 165;
  const barAreaW = chartW - labelW - 55;

  for (const bar of bars) {
    ensureSpace(doc, 26);
    const y = doc.y;
    const pct = Math.max(0, Math.min(100, Number(bar.value) || 0));
    const fillW = Math.max(pct > 0 ? 4 : 0, (pct / 100) * barAreaW);

    doc
      .fillColor(SLATE_DARK)
      .font('Helvetica-Bold')
      .fontSize(9)
      .text(String(bar.label), 45, y + 3, { width: labelW - 8, ellipsis: true });

    doc
      .roundedRect(45 + labelW, y + 2, barAreaW, 12, 4)
      .fill('#E2E8F0');

    if (fillW > 0) {
      doc
        .roundedRect(45 + labelW, y + 2, fillW, 12, 4)
        .fill(bar.color || ORANGE);
    }

    doc
      .fillColor(SLATE_DARK)
      .font('Helvetica-Bold')
      .fontSize(9)
      .text(`${pct}%`, 45 + labelW + barAreaW + 8, y + 3, { width: 45 });

    doc.y = y + 22;
  }
  doc.y += 4;
}

function drawTable(doc, headers = [], rows = [], colWidths = []) {
  const totalW = doc.page.width - 90;
  const widths =
    colWidths.length === headers.length
      ? colWidths
      : headers.map(() => totalW / headers.length);

  const drawHeaderRow = () => {
    ensureSpace(doc, 28);
    const y = doc.y;
    doc.rect(45, y, totalW, 22).fill(NAVY);
    let x = 45;
    headers.forEach((h, i) => {
      doc
        .fillColor('#FFFFFF')
        .font('Helvetica-Bold')
        .fontSize(8.5)
        .text(String(h), x + 6, y + 7, { width: widths[i] - 12, ellipsis: true });
      x += widths[i];
    });
    doc.y = y + 22;
  };

  if (!rows.length) {
    ensureSpace(doc, 28);
    doc
      .roundedRect(45, doc.y, totalW, 24, 4)
      .fillAndStroke(BG_SOFT, BORDER_LIGHT);
    doc
      .fillColor(SLATE_MUTED)
      .font('Helvetica-Oblique')
      .fontSize(8.5)
      .text('No records available.', 53, doc.y + 8);
    doc.y += 30;
    return;
  }

  drawHeaderRow();

  rows.forEach((row, idx) => {
    const rowH = 22;
    if (ensureSpace(doc, rowH + 6)) {
      drawHeaderRow();
    }
    const y = doc.y;
    const fill = idx % 2 === 0 ? '#FFFFFF' : BG_SOFT;
    doc.rect(45, y, totalW, rowH).fillAndStroke(fill, BORDER_LIGHT);
    let x = 45;
    row.forEach((cell, i) => {
      doc
        .fillColor(SLATE_DARK)
        .font('Helvetica')
        .fontSize(8.5)
        .text(String(cell ?? '-'), x + 6, y + 7, {
          width: widths[i] - 12,
          ellipsis: true,
        });
      x += widths[i];
    });
    doc.y = y + rowH;
  });
  doc.y += 10;
}

async function resolveImageBuffer(photo) {
  try {
    if (!photo || !photo.imageUrl) return null;
    if (photo.storageProvider === 'local' || photo.imageUrl.startsWith('/uploads/')) {
      const relative = photo.imageUrl.replace(/^\/+/, '');
      const fullPath = path.join(process.cwd(), relative);
      if (fs.existsSync(fullPath)) {
        return await fs.promises.readFile(fullPath);
      }
      return null;
    }
    if (/^https?:\/\//i.test(photo.imageUrl)) {
      const res = await fetch(photo.imageUrl);
      if (!res.ok) return null;
      const ab = await res.arrayBuffer();
      return Buffer.from(ab);
    }
    return null;
  } catch {
    return null;
  }
}

async function drawPhotosGrid(doc, photos = []) {
  if (!Array.isArray(photos) || photos.length === 0) return;
  drawSectionHeading(doc, `Site Photographs (${photos.length})`);

  const boxW = (doc.page.width - 105) / 2;
  const boxH = 135;

  for (let i = 0; i < Math.min(photos.length, 6); i += 2) {
    ensureSpace(doc, boxH + 25);
    const startY = doc.y;
    const pair = [photos[i], photos[i + 1]].filter(Boolean);

    for (let j = 0; j < pair.length; j += 1) {
      const photo = pair[j];
      const x = 45 + j * (boxW + 15);
      doc
        .roundedRect(x, startY, boxW, boxH + 20, 4)
        .fillAndStroke(BG_SOFT, BORDER_LIGHT);

      const imgBuf = await resolveImageBuffer(photo);
      if (imgBuf) {
        try {
          doc.image(imgBuf, x + 6, startY + 6, {
            fit: [boxW - 12, boxH - 10],
            align: 'center',
            valign: 'center',
          });
        } catch {
          doc
            .fillColor(SLATE_MUTED)
            .fontSize(8)
            .text('Image preview unavailable (unsupported format)', x + 10, startY + 55, {
              width: boxW - 20,
              align: 'center',
            });
        }
      } else {
        doc
          .fillColor(SLATE_MUTED)
          .fontSize(8)
          .text('Image file unavailable', x + 10, startY + 55, {
            width: boxW - 20,
            align: 'center',
          });
      }

      doc
        .fillColor(SLATE_DARK)
        .font('Helvetica')
        .fontSize(8)
        .text(
          photo.caption || photo.originalName || 'Site progress photograph',
          x + 8,
          startY + boxH + 2,
          { width: boxW - 16, ellipsis: true }
        );
    }
    doc.y = startY + boxH + 28;
  }
}

function finalizePageNumbers(doc) {
  const range = doc.bufferedPageRange();
  const generatedText = `Generated: ${new Date().toLocaleString()}`;

  for (let i = range.start; i < range.start + range.count; i += 1) {
    doc.switchToPage(i);
    const footerY = doc.page.height - 32;
    doc
      .moveTo(45, footerY - 6)
      .lineTo(doc.page.width - 45, footerY - 6)
      .lineWidth(0.5)
      .strokeColor(BORDER_LIGHT)
      .stroke();

    doc
      .fillColor(SLATE_MUTED)
      .font('Helvetica')
      .fontSize(8)
      .text(generatedText, 45, footerY, { width: 280 });

    doc.text(`Page ${i + 1} of ${range.count}`, doc.page.width - 145, footerY, {
      width: 100,
      align: 'right',
    });
  }
}

/**
 * 1. Daily Progress Report PDF
 */
async function generateDailyReportPdf({ report, activities = [], photos = [], project, tasks = [] }) {
  return createDocBuffer(async (doc) => {
    drawHeader(doc, {
      reportTitle: 'Daily Progress Report',
      subtitle: `Project: ${report.projectName || project?.name || 'N/A'}`,
      codeBadge: report.reportCode,
      isSampleData: report.isSampleData,
    });

    drawSectionHeading(doc, 'Project & Report Overview');
    drawKeyValueGrid(doc, [
      { label: 'Project Name', value: report.projectName || project?.name },
      { label: 'Project Code / Status', value: `${project?.projectId || report.projectId} (${project?.status || 'Active'})` },
      { label: 'Reporting Date', value: fmtDate(report.reportDate) },
      { label: 'Client', value: project?.client || 'N/A' },
      { label: 'Workers Involved', value: `${report.workersInvolved || 0} workers` },
      { label: 'Total Work Hours', value: `${report.totalWorkHours || 0} hours` },
      { label: 'Prepared By', value: `${report.createdBy?.name || 'Site Engineer'} (${report.createdBy?.role || 'Staff'})` },
      { label: 'Project Schedule', value: `${fmtDate(project?.startDate)} – ${fmtDate(project?.endDate)}` },
    ]);

    drawProgressChart(doc, 'Progress Metrics Snapshot', [
      {
        label: 'Task Completion Avg %',
        value: report.progressSnapshot?.taskCompletionPercentage || 0,
        color: '#10B981',
      },
      {
        label: 'Project Completion %',
        value: report.progressSnapshot?.projectCompletionPercentage || 0,
        color: NAVY,
      },
      {
        label: 'Weekly Activity Progress %',
        value: report.progressSnapshot?.weeklyProgressPercentage || 0,
        color: ORANGE,
      },
    ]);

    drawSectionHeading(doc, 'Work Description');
    ensureSpace(doc, 40);
    doc
      .fillColor(SLATE_DARK)
      .font('Helvetica')
      .fontSize(9.5)
      .text(report.workDescription || 'No description provided.', 45, doc.y, {
        width: doc.page.width - 90,
      });
    doc.y += 12;

    const completedActs = activities.filter((a) => a.status === 'Completed');
    const pendingActs = activities.filter((a) => a.status !== 'Completed');
    const pendingTasks = tasks.filter((t) => t.status !== 'Completed');

    drawSectionHeading(doc, `Completed Activities (${completedActs.length})`);
    drawTable(
      doc,
      ['Activity Name', 'Description', 'Completion', 'Weight'],
      completedActs.map((a) => [
        a.activityName,
        a.description || '-',
        `${a.completionPercentage}%`,
        a.weight || 1,
      ]),
      [140, 215, 80, 70]
    );

    drawSectionHeading(
      doc,
      `Pending / In-Progress Activities & Tasks (${pendingActs.length + pendingTasks.length})`
    );
    const combinedPendingRows = [
      ...pendingActs.map((a) => [
        a.activityName,
        a.status,
        `${a.completionPercentage}%`,
        'Report Activity',
      ]),
      ...pendingTasks.map((t) => [
        t.title,
        t.status,
        `${t.progress ?? 0}%`,
        'Project Task',
      ]),
    ];
    drawTable(
      doc,
      ['Item Name', 'Status', 'Completion', 'Source'],
      combinedPendingRows,
      [190, 100, 90, 125]
    );

    drawSectionHeading(doc, 'Challenges, Delays & Remarks');
    drawKeyValueGrid(doc, [
      { label: 'Challenges Encountered', value: report.challenges || 'None reported' },
      { label: 'Construction Delays', value: report.delays || 'No delays reported' },
    ]);
    if (report.remarks) {
      ensureSpace(doc, 30);
      doc
        .fillColor(SLATE_DARK)
        .font('Helvetica')
        .fontSize(9)
        .text(`Remarks: ${report.remarks}`, 45, doc.y);
      doc.y += 12;
    }

    await drawPhotosGrid(doc, photos);
  });
}

/**
 * 2. Weekly Progress Report PDF
 */
async function generateWeeklyReportPdf({ weeklyReport, dailyReports = [], photos = [], project }) {
  return createDocBuffer(async (doc) => {
    drawHeader(doc, {
      reportTitle: 'Weekly Progress Report',
      subtitle: `Reporting Period: ${fmtDate(weeklyReport.startDate)} – ${fmtDate(weeklyReport.endDate)}`,
      codeBadge: weeklyReport.weeklyCode,
      isSampleData: weeklyReport.isSampleData,
    });

    drawSectionHeading(doc, 'Project & Period Details');
    drawKeyValueGrid(doc, [
      { label: 'Project Name', value: weeklyReport.projectName || project?.name },
      { label: 'Client', value: project?.client || 'N/A' },
      { label: 'Reporting Period', value: `${fmtDate(weeklyReport.startDate)} – ${fmtDate(weeklyReport.endDate)}` },
      { label: 'Daily Reports Included', value: `${dailyReports.length} report(s)` },
      { label: 'Completed Tasks', value: `${weeklyReport.completedTasksCount} task(s)` },
      { label: 'Pending Tasks', value: `${weeklyReport.pendingTasksCount} task(s)` },
      { label: 'Total Labor Logged', value: `${weeklyReport.totalWorkersLogged || 0} worker-shifts` },
      { label: 'Total Hours Logged', value: `${weeklyReport.totalHoursLogged || 0} hours` },
    ]);

    drawProgressChart(doc, 'Planned vs. Actual & Weekly Progress', [
      { label: 'Planned Baseline %', value: weeklyReport.plannedProgress || 0, color: '#94A3B8' },
      { label: 'Actual Project Completion %', value: weeklyReport.actualProgress || 0, color: NAVY },
      { label: 'Weekly Activity Progress %', value: weeklyReport.weeklyProgress || 0, color: ORANGE },
    ]);

    drawSectionHeading(doc, 'Executive Summary');
    ensureSpace(doc, 40);
    doc
      .fillColor(SLATE_DARK)
      .font('Helvetica')
      .fontSize(9.5)
      .text(weeklyReport.summary || 'No summary available.', 45, doc.y, {
        width: doc.page.width - 90,
      });
    doc.y += 12;

    drawSectionHeading(
      doc,
      `Completed Activities (${weeklyReport.completedActivities?.length || 0})`
    );
    drawTable(
      doc,
      ['Activity Name', 'Description', 'Date'],
      (weeklyReport.completedActivities || []).map((a) => [
        a.activityName,
        a.description || '-',
        fmtDate(a.reportDate),
      ]),
      [155, 250, 100]
    );

    drawSectionHeading(
      doc,
      `Pending Activities (${weeklyReport.pendingActivities?.length || 0})`
    );
    drawTable(
      doc,
      ['Activity Name', 'Description', 'Status', 'Completion'],
      (weeklyReport.pendingActivities || []).map((a) => [
        a.activityName,
        a.description || '-',
        a.status || 'Pending',
        `${a.completionPercentage ?? 0}%`,
      ]),
      [140, 195, 90, 80]
    );

    drawSectionHeading(
      doc,
      `Reported Delays & Challenges (${weeklyReport.delaysAndChallenges?.length || 0})`
    );
    drawTable(
      doc,
      ['Report ID', 'Date', 'Challenges', 'Delays'],
      (weeklyReport.delaysAndChallenges || []).map((d) => [
        d.reportCode || '-',
        fmtDate(d.reportDate),
        d.challenges || 'None',
        d.delays || 'None',
      ]),
      [95, 80, 165, 165]
    );

    await drawPhotosGrid(doc, photos);
  });
}

/**
 * 3. Project Progress Summary PDF
 */
async function generateProjectSummaryPdf({
  project,
  breakdown,
  dailyReports = [],
  weeklyReports = [],
  photos = [],
  expensesSummary,
}) {
  return createDocBuffer(async (doc) => {
    drawHeader(doc, {
      reportTitle: 'Project Progress Summary Report',
      subtitle: `${project.name} (${project.projectId || project.id})`,
      codeBadge: 'PROJECT SUMMARY',
      isSampleData: project.isSampleData,
    });

    drawSectionHeading(doc, 'Project Information');
    drawKeyValueGrid(doc, [
      { label: 'Project Name', value: project.name },
      { label: 'Project ID / Status', value: `${project.projectId || project.id} — ${project.status}` },
      { label: 'Client', value: project.client || 'N/A' },
      { label: 'Project Manager', value: project.projectManager?.name || 'Assigned PM' },
      { label: 'Schedule Period', value: `${fmtDate(project.startDate)} – ${fmtDate(project.endDate)}` },
      { label: 'Location', value: [project.location?.address, project.location?.city].filter(Boolean).join(', ') || 'Site' },
      { label: 'Daily Reports Logged', value: `${dailyReports.length} report(s)` },
      { label: 'Weekly Reports Generated', value: `${weeklyReports.length} report(s)` },
    ]);

    drawProgressChart(doc, 'Overall Progress Breakdown', [
      { label: 'Planned Schedule Baseline %', value: project.plannedProgress || 0, color: '#94A3B8' },
      { label: 'Weighted Project Completion %', value: breakdown.weightedProjectCompletionPercentage || 0, color: NAVY },
      { label: 'Simple Task Completion Ratio %', value: breakdown.simpleProjectCompletionPercentage || 0, color: '#0EA5E9' },
      { label: 'Avg Task Completion %', value: breakdown.averageTaskCompletionPercentage || 0, color: '#10B981' },
      { label: 'Recent Weekly Progress (7d) %', value: breakdown.weeklyProgressPercentage || 0, color: ORANGE },
    ]);

    const completedTasks = (breakdown.taskItems || []).filter((t) => t.status === 'Completed');
    const pendingTasks = (breakdown.taskItems || []).filter((t) => t.status !== 'Completed');

    drawSectionHeading(doc, `Completed Tasks (${completedTasks.length})`);
    drawTable(
      doc,
      ['Task Title', 'Weight', 'Completion %', 'Weighted Impact'],
      completedTasks.map((t) => [
        t.title,
        t.weight,
        `${t.taskCompletionPercentage}%`,
        `+${t.weightedContributionPercentage}%`,
      ]),
      [225, 80, 100, 100]
    );

    drawSectionHeading(doc, `Pending & In-Progress Tasks (${pendingTasks.length})`);
    drawTable(
      doc,
      ['Task Title', 'Status', 'Weight', 'Completion %'],
      pendingTasks.map((t) => [
        t.title,
        t.status,
        t.weight,
        `${t.taskCompletionPercentage}%`,
      ]),
      [225, 100, 80, 100]
    );

    drawSectionHeading(doc, 'Recent Challenges & Delays');
    const delayRows = dailyReports
      .filter(
        (r) =>
          (r.challenges && r.challenges.toLowerCase() !== 'none') ||
          (r.delays && r.delays.toLowerCase() !== 'none')
      )
      .slice(0, 8)
      .map((r) => [
        r.reportCode,
        fmtDate(r.reportDate),
        r.challenges || 'None',
        r.delays || 'None',
      ]);
    drawTable(doc, ['Report ID', 'Date', 'Challenges', 'Delays'], delayRows, [95, 80, 165, 165]);

    if (expensesSummary) {
      drawSectionHeading(doc, 'Materials & Expenses Integration Snapshot (Member 3)');
      drawKeyValueGrid(doc, [
        { label: 'Total Recorded Expenses', value: `Rs. ${Number(expensesSummary.totalExpenses || 0).toLocaleString()}` },
        { label: 'Paid Expenses / Active Materials', value: `Rs. ${Number(expensesSummary.paidExpenses || 0).toLocaleString()} (${expensesSummary.activeMaterialsCount || 0} materials)` },
      ]);
    }

    await drawPhotosGrid(doc, photos);
  });
}

module.exports = {
  generateDailyReportPdf,
  generateWeeklyReportPdf,
  generateProjectSummaryPdf,
};
