/**
 * BLINKIT AI-POWERED RETAIL SALES INTELLIGENCE & AUTOMATION SYSTEM
 *
 * Data source:
 * - Raw_Data: original historical dataset (kept unchanged)
 * - Daily_Simulated_Data: 50 clearly identified synthetic records per day
 * - Combined_Sales_Data: original + synthetic records
 *
 * Daily workflow:
 * 1. Generate today's synthetic records (if not already generated)
 * 2. Refresh Combined_Sales_Data
 * 3. Rebuild sales analysis and insights
 * 4. Rebuild dashboard
 * 5. Generate AI report
 * 6. Detect outlet-level anomalies
 * 7. Send report, anomaly summary and charts to Telegram
 *
 * IMPORTANT:
 * Synthetic records are simulated data, not actual live Blinkit transactions.
 * Keep API keys and Telegram credentials in Apps Script > Project Settings
 * > Script Properties. Never paste credentials into code or public repositories.
 */


/* =========================================================
   1. CONNECTION AND BASIC DATA VALIDATION
   ========================================================= */

function testBlinkITConnection() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName("Raw_Data");

  if (!sheet) {
    throw new Error("Raw_Data sheet not found.");
  }

  const data = sheet.getDataRange().getValues();

  if (data.length < 2) {
    throw new Error("Raw_Data does not contain any records.");
  }

  const headers = data[0].map(h => String(h).trim());

  const requiredColumns = [
    "Item Fat Content",
    "Item Identifier",
    "Item Type",
    "Outlet Establishment Year",
    "Outlet Identifier",
    "Outlet Location Type",
    "Outlet Size",
    "Outlet Type",
    "Item Visibility",
    "Item Weight",
    "Sales",
    "Rating"
  ];

  const missingColumns = requiredColumns.filter(
    column => !headers.includes(column)
  );

  if (missingColumns.length > 0) {
    throw new Error("Missing columns: " + missingColumns.join(", "));
  }

  const records = data.slice(1);
  const salesIndex = headers.indexOf("Sales");
  const ratingIndex = headers.indexOf("Rating");

  const totalSales = records.reduce(
    (sum, row) => sum + (Number(row[salesIndex]) || 0),
    0
  );

  const ratings = records
    .map(row => Number(row[ratingIndex]))
    .filter(value => Number.isFinite(value) && value > 0);

  const averageRating = ratings.length
    ? ratings.reduce((sum, value) => sum + value, 0) / ratings.length
    : 0;

  Logger.log("===== BLINKIT DATA CONNECTION =====");
  Logger.log("Spreadsheet: " + ss.getName());
  Logger.log("Original records: " + records.length);
  Logger.log("Total columns: " + headers.length);
  Logger.log("Original dataset sales: " + totalSales.toFixed(2));
  Logger.log("Average rating: " + averageRating.toFixed(2));
  Logger.log("Connection successful.");
}


/* =========================================================
   2. KPI CALCULATION
   Uses Combined_Sales_Data
   ========================================================= */

function calculateKPIs() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName("Combined_Sales_Data");

  if (!sheet) {
    throw new Error("Combined_Sales_Data not found. Run refreshCombinedSalesData() first.");
  }

  const data = sheet.getDataRange().getValues();

  if (data.length < 2) {
    throw new Error("Combined_Sales_Data has no records.");
  }

  const headers = data[0].map(h => String(h).trim());
  const records = data.slice(1);

  const salesIndex = headers.indexOf("Sales");
  const ratingIndex = headers.indexOf("Rating");
  const outletIndex = headers.indexOf("Outlet Identifier");
  const typeIndex = headers.indexOf("Item Type");
  const weightIndex = headers.indexOf("Item Weight");

  if ([salesIndex, ratingIndex, outletIndex, typeIndex, weightIndex].includes(-1)) {
    throw new Error("One or more required columns are missing.");
  }

  const totalSales = records.reduce(
    (sum, row) => sum + (Number(row[salesIndex]) || 0),
    0
  );

  const ratings = records
    .map(row => Number(row[ratingIndex]))
    .filter(value => Number.isFinite(value) && value > 0);

  const averageRating = ratings.length
    ? ratings.reduce((a, b) => a + b, 0) / ratings.length
    : 0;

  const outlets = new Set(
    records.map(row => row[outletIndex]).filter(Boolean)
  );

  const categories = new Set(
    records.map(row => row[typeIndex]).filter(Boolean)
  );

  const missingWeight = records.filter(
    row => row[weightIndex] === "" || row[weightIndex] === null
  ).length;

  Logger.log("===== COMBINED GROCERY SALES KPIs =====");
  Logger.log("Total records: " + records.length);
  Logger.log("Total sales: " + totalSales.toFixed(2));
  Logger.log("Average sales per record: " + (totalSales / records.length).toFixed(2));
  Logger.log("Total outlets: " + outlets.size);
  Logger.log("Product categories: " + categories.size);
  Logger.log("Average rating: " + averageRating.toFixed(2));
  Logger.log("Missing item weight: " + missingWeight);

  return {
    totalRecords: records.length,
    totalSales: totalSales,
    averageSales: totalSales / records.length,
    totalOutlets: outlets.size,
    totalCategories: categories.size,
    averageRating: averageRating,
    missingWeight: missingWeight
  };
}


/* =========================================================
   3. CONSOLE SALES ANALYSIS
   Uses Combined_Sales_Data
   ========================================================= */

function analyzeSales() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName("Combined_Sales_Data");

  if (!sheet) {
    throw new Error("Combined_Sales_Data not found.");
  }

  const data = sheet.getDataRange().getValues();
  const headers = data[0].map(h => String(h).trim());

  const outletIndex = headers.indexOf("Outlet Identifier");
  const categoryIndex = headers.indexOf("Item Type");
  const salesIndex = headers.indexOf("Sales");

  if ([outletIndex, categoryIndex, salesIndex].includes(-1)) {
    throw new Error("Required analysis columns not found.");
  }

  const outletSales = {};
  const categorySales = {};

  for (let i = 1; i < data.length; i++) {
    const outlet = data[i][outletIndex];
    const category = data[i][categoryIndex];
    const sales = Number(data[i][salesIndex]) || 0;

    if (outlet) {
      outletSales[outlet] = (outletSales[outlet] || 0) + sales;
    }

    if (category) {
      categorySales[category] = (categorySales[category] || 0) + sales;
    }
  }

  const outletRanking = Object.entries(outletSales).sort((a, b) => b[1] - a[1]);
  const categoryRanking = Object.entries(categorySales).sort((a, b) => b[1] - a[1]);

  Logger.log("===== OUTLET-WISE SALES =====");
  outletRanking.forEach((item, index) => {
    Logger.log((index + 1) + ". " + item[0] + " : " + item[1].toFixed(2));
  });

  Logger.log("===== CATEGORY-WISE SALES =====");
  categoryRanking.forEach((item, index) => {
    Logger.log((index + 1) + ". " + item[0] + " : " + item[1].toFixed(2));
  });

  if (outletRanking.length && categoryRanking.length) {
    Logger.log("Top outlet: " + outletRanking[0][0]);
    Logger.log("Top category: " + categoryRanking[0][0]);
  }

  Logger.log("Analysis completed.");
}


/* =========================================================
   4. SAVE OUTLET-WISE AND CATEGORY-WISE ANALYSIS
   Uses Combined_Sales_Data
   ========================================================= */

function saveSalesAnalysis() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName("Combined_Sales_Data");

  if (!sheet) {
    throw new Error("Combined_Sales_Data not found. Run refreshCombinedSalesData() first.");
  }

  const data = sheet.getDataRange().getValues();
  const headers = data[0].map(header => String(header).trim());

  const outletIndex = headers.indexOf("Outlet Identifier");
  const categoryIndex = headers.indexOf("Item Type");
  const salesIndex = headers.indexOf("Sales");

  if ([outletIndex, categoryIndex, salesIndex].includes(-1)) {
    throw new Error("Required columns not found in Combined_Sales_Data.");
  }

  const outletSales = {};
  const categorySales = {};

  for (let i = 1; i < data.length; i++) {
    const outlet = data[i][outletIndex];
    const category = data[i][categoryIndex];
    const sales = Number(data[i][salesIndex]) || 0;

    if (outlet) {
      outletSales[outlet] = (outletSales[outlet] || 0) + sales;
    }

    if (category) {
      categorySales[category] = (categorySales[category] || 0) + sales;
    }
  }

  const outletRanking = Object.entries(outletSales).sort((a, b) => b[1] - a[1]);
  const categoryRanking = Object.entries(categorySales).sort((a, b) => b[1] - a[1]);

  function createAnalysisSheet(name, heading, ranking) {
    let resultSheet = ss.getSheetByName(name);

    if (!resultSheet) {
      resultSheet = ss.insertSheet(name);
    } else {
      resultSheet.clearContents();
    }

    const output = [["Rank", heading, "Total Sales"]];

    ranking.forEach((item, index) => {
      output.push([
        index + 1,
        item[0],
        Number(item[1].toFixed(2))
      ]);
    });

    resultSheet.getRange(1, 1, output.length, 3).setValues(output);

    resultSheet.getRange(1, 1, 1, 3)
      .setFontWeight("bold")
      .setBackground("#16A34A")
      .setFontColor("#FFFFFF");

    if (ranking.length > 0) {
      resultSheet.getRange(2, 3, ranking.length, 1)
        .setNumberFormat("#,##0.00");
    }

    resultSheet.setFrozenRows(1);
    resultSheet.autoResizeColumns(1, 3);
  }

  createAnalysisSheet("Outlet_Sales_Analysis", "Outlet Identifier", outletRanking);
  createAnalysisSheet("Category_Sales_Analysis", "Item Type", categoryRanking);

  Logger.log("===== COMBINED SALES ANALYSIS SAVED =====");
  Logger.log("Records analysed: " + (data.length - 1));
  Logger.log("Outlets: " + outletRanking.length);
  Logger.log("Categories: " + categoryRanking.length);
  Logger.log("Analysis sheets updated successfully.");
}


/* =========================================================
   5. GENERATE SALES INSIGHTS
   ========================================================= */

function generateSalesInsights() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();

  const outletSheet = ss.getSheetByName("Outlet_Sales_Analysis");
  const categorySheet = ss.getSheetByName("Category_Sales_Analysis");
  const combinedSheet = ss.getSheetByName("Combined_Sales_Data");
  const simulatedSheet = ss.getSheetByName("Daily_Simulated_Data");

  if (!outletSheet || !categorySheet || !combinedSheet || !simulatedSheet) {
    throw new Error("One or more required analysis/data sheets are missing.");
  }

  const outlets = outletSheet.getDataRange().getValues().slice(1);
  const categories = categorySheet.getDataRange().getValues().slice(1);

  if (!outlets.length || !categories.length) {
    throw new Error("Outlet or category analysis is empty.");
  }

  const totalSales = outlets.reduce((sum, row) => sum + (Number(row[2]) || 0), 0);
  const totalRecords = combinedSheet.getLastRow() - 1;
  const simulatedRecords = Math.max(0, simulatedSheet.getLastRow() - 1);
  const originalRecords = totalRecords - simulatedRecords;

  const topOutlet = outlets[0];
  const lowOutlet = outlets[outlets.length - 1];
  const topCategory = categories[0];
  const lowCategory = categories[categories.length - 1];

  const insights = [
    ["Metric", "Sales Insight"],
    ["Total Sales", totalSales.toFixed(2)],
    ["Total Records", totalRecords],
    ["Original Historical Records", originalRecords],
    ["Synthetic Simulated Records", simulatedRecords],
    ["Top Outlet", topOutlet[1] + " : " + Number(topOutlet[2]).toFixed(2)],
    ["Lowest Outlet", lowOutlet[1] + " : " + Number(lowOutlet[2]).toFixed(2)],
    ["Top Category", topCategory[1] + " : " + Number(topCategory[2]).toFixed(2)],
    ["Lowest Category", lowCategory[1] + " : " + Number(lowCategory[2]).toFixed(2)],
    ["Outlet Recommendation", "Investigate sales performance at " + lowOutlet[1]],
    ["Category Recommendation", "Review demand and stock planning for " + lowCategory[1]],
    ["Top 3 Outlets", outlets.slice(0, 3).map(row => row[1]).join(", ")],
    ["Top 3 Categories", categories.slice(0, 3).map(row => row[1]).join(", ")]
  ];

  let sheet = ss.getSheetByName("Sales_Insights");

  if (!sheet) {
    sheet = ss.insertSheet("Sales_Insights");
  } else {
    sheet.clearContents();
  }

  sheet.getRange(1, 1, insights.length, 2).setValues(insights);

  sheet.getRange(1, 1, 1, 2)
    .setFontWeight("bold")
    .setBackground("#16A34A")
    .setFontColor("#FFFFFF");

  sheet.setFrozenRows(1);
  sheet.autoResizeColumns(1, 2);

  Logger.log("Sales insights generated.");
  Logger.log("Total sales: " + totalSales.toFixed(2));
  Logger.log("Original records: " + originalRecords);
  Logger.log("Synthetic records: " + simulatedRecords);
}


/* =========================================================
   6. CREATE SALES DASHBOARD
   ========================================================= */

function createSalesDashboard() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();

  const outletSheet = ss.getSheetByName("Outlet_Sales_Analysis");
  const categorySheet = ss.getSheetByName("Category_Sales_Analysis");

  if (!outletSheet || !categorySheet) {
    throw new Error("Run saveSalesAnalysis() before creating the dashboard.");
  }

  const outlets = outletSheet.getDataRange().getValues().slice(1);
  const categories = categorySheet.getDataRange().getValues().slice(1);

  if (!outlets.length || !categories.length) {
    throw new Error("Analysis sheets contain no chart data.");
  }

  const totalSales = outlets.reduce((sum, row) => sum + (Number(row[2]) || 0), 0);

  let dashboard = ss.getSheetByName("Sales_Dashboard");

  if (!dashboard) {
    dashboard = ss.insertSheet("Sales_Dashboard");
  } else {
    dashboard.getCharts().forEach(chart => dashboard.removeChart(chart));
    dashboard.clear();
  }

  dashboard.setHiddenGridlines(true);

  dashboard.getRange("A1:H1").merge()
    .setValue("BLINKIT AI-POWERED RETAIL SALES DASHBOARD")
    .setFontSize(18)
    .setFontWeight("bold")
    .setFontColor("#FFFFFF")
    .setBackground("#16A34A")
    .setHorizontalAlignment("center");

  const metrics = [
    ["Total Sales", Number(totalSales.toFixed(2))],
    ["Total Outlets", outlets.length],
    ["Total Categories", categories.length],
    ["Top Outlet", outlets[0][1]],
    ["Top Category", categories[0][1]]
  ];

  dashboard.getRange(3, 1, metrics.length, 2).setValues(metrics);

  dashboard.getRange("A3:A7")
    .setFontWeight("bold")
    .setBackground("#DCFCE7");

  dashboard.getRange("B3").setNumberFormat("#,##0.00");

  const outletChart = dashboard.newChart()
    .setChartType(Charts.ChartType.BAR)
    .addRange(outletSheet.getRange(1, 2, outlets.length + 1, 2))
    .setOption("title", "Outlet-wise Sales")
    .setOption("legend", { position: "none" })
    .setOption("width", 600)
    .setOption("height", 400)
    .setPosition(10, 1, 0, 0)
    .build();

  dashboard.insertChart(outletChart);

  const categoryChart = dashboard.newChart()
    .setChartType(Charts.ChartType.BAR)
    .addRange(categorySheet.getRange(1, 2, categories.length + 1, 2))
    .setOption("title", "Category-wise Sales")
    .setOption("legend", { position: "none" })
    .setOption("width", 600)
    .setOption("height", 450)
    .setPosition(32, 1, 0, 0)
    .build();

  dashboard.insertChart(categoryChart);

  dashboard.setColumnWidth(1, 200);
  dashboard.setColumnWidth(2, 240);

  Logger.log("Sales dashboard created/updated.");
  Logger.log("Dashboard total sales: " + totalSales.toFixed(2));
}


/* =========================================================
   7. GEMINI API CONNECTION TEST
   ========================================================= */

function testGeminiAPI() {
  const apiKey = PropertiesService.getScriptProperties().getProperty("GEMINI_API_KEY");

  if (!apiKey) {
    throw new Error("GEMINI_API_KEY not found in Script Properties.");
  }

  const url = "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent";

  const payload = {
    contents: [{
      parts: [{
        text: "Reply with: Gemini API connected successfully."
      }]
    }]
  };

  const response = UrlFetchApp.fetch(url, {
    method: "post",
    contentType: "application/json",
    headers: { "x-goog-api-key": apiKey },
    payload: JSON.stringify(payload),
    muteHttpExceptions: true
  });

  Logger.log("Status Code: " + response.getResponseCode());
  Logger.log(response.getContentText());

  if (response.getResponseCode() !== 200) {
    throw new Error("Gemini API test failed. Check the execution log.");
  }
}


/* =========================================================
   8. GENERATE AI SALES REPORT
   Uses refreshed Sales_Insights
   ========================================================= */

function generateAISalesReport() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName("Sales_Insights");

  if (!sheet) {
    throw new Error("Sales_Insights sheet not found. Run generateSalesInsights() first.");
  }

  const lastRow = sheet.getLastRow();

  if (lastRow < 2) {
    throw new Error("Sales_Insights does not contain any insights.");
  }

  const data = sheet.getRange(2, 1, lastRow - 1, 2).getDisplayValues();

  const summary = data
    .filter(row => row[0] || row[1])
    .map(row => row[0] + ": " + row[1])
    .join("\n");

  const apiKey = PropertiesService.getScriptProperties().getProperty("GEMINI_API_KEY");

  if (!apiKey) {
    throw new Error("GEMINI_API_KEY not found in Script Properties.");
  }

  const url = "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent";

  const prompt = `
You are a professional retail sales analyst.

Analyse the following retail sales dataset summary:

${summary}

The dataset contains original historical records and simulated synthetic records.
The synthetic records are created for project demonstration and are NOT actual live Blinkit transactions.
Clearly disclose this limitation in the report.

Generate a professional sales intelligence report in simple English.

Include:
1. Executive Summary
2. Dataset Overview (original and simulated records)
3. Top Performing Outlet
4. Lowest Performing Outlet
5. Best Selling Category
6. Lowest Selling Category
7. Key Business Insights
8. Actionable Recommendations
9. Limitations
10. Conclusion

Use only the provided data.
Do not invent statistics, dates, or reasons.
Mention possible causes only as hypotheses.
Do not describe synthetic data as real Blinkit sales.
`;

  const payload = {
    contents: [{
      parts: [{ text: prompt }]
    }]
  };

  const response = UrlFetchApp.fetch(url, {
    method: "post",
    contentType: "application/json",
    headers: { "x-goog-api-key": apiKey },
    payload: JSON.stringify(payload),
    muteHttpExceptions: true
  });

  const status = response.getResponseCode();
  Logger.log("Gemini Status Code: " + status);

  if (status !== 200) {
    Logger.log(response.getContentText());
    throw new Error("Gemini report generation failed. Check execution log.");
  }

  const result = JSON.parse(response.getContentText());

  const report = result.candidates?.[0]?.content?.parts
    ?.filter(part => part.text && !part.thought)
    .map(part => part.text)
    .join("\n");

  if (!report) {
    throw new Error("No AI report received from Gemini.");
  }

  let reportSheet = ss.getSheetByName("AI_Sales_Report");

  if (!reportSheet) {
    reportSheet = ss.insertSheet("AI_Sales_Report");
  }

  reportSheet.clearContents();

  reportSheet.getRange("A1")
    .setValue("BLINKIT AI SALES INTELLIGENCE REPORT")
    .setFontWeight("bold")
    .setFontSize(16);

  reportSheet.getRange("A2").setValue("Generated: " + new Date());
  reportSheet.getRange("A3").setValue("Dataset includes original historical and simulated synthetic records. Synthetic records are not live Blinkit transactions.");

  reportSheet.getRange("A5")
    .setValue(report)
    .setWrap(true)
    .setVerticalAlignment("top");

  reportSheet.setColumnWidth(1, 800);
  reportSheet.autoResizeRows(5, 1);

  Logger.log("AI Sales Report generated successfully.");
}


/* =========================================================
   9. OUTLET-LEVEL ANOMALY DETECTION
   Uses Combined_Sales_Data
   Note: Cross-sectional comparison against average outlet sales.
   It is not time-series anomaly detection.
   ========================================================= */

function detectSalesAnomalies() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const source = ss.getSheetByName("Combined_Sales_Data");

  if (!source) {
    throw new Error("Combined_Sales_Data not found. Run refreshCombinedSalesData() first.");
  }

  const data = source.getDataRange().getValues();
  const headers = data[0].map(h => String(h).trim());

  const outletCol = headers.indexOf("Outlet Identifier");
  const salesCol = headers.indexOf("Sales");

  if (outletCol === -1 || salesCol === -1) {
    throw new Error("Required columns not found in Combined_Sales_Data.");
  }

  const totals = new Map();

  for (let i = 1; i < data.length; i++) {
    const outlet = String(data[i][outletCol] || "").trim();
    const value = Number(data[i][salesCol]);

    if (!outlet || !Number.isFinite(value)) continue;

    totals.set(outlet, (totals.get(outlet) || 0) + value);
  }

  if (totals.size === 0) {
    throw new Error("No valid outlet sales data found.");
  }

  const totalSales = [...totals.values()].reduce((a, b) => a + b, 0);
  const average = totalSales / totals.size;

  if (average <= 0) {
    throw new Error("Average outlet sales must be positive.");
  }

  const results = [
    ["Outlet", "Total Sales", "Average Sales", "Deviation %", "Status"]
  ];

  for (const [outlet, sales] of totals) {
    const deviation = (sales - average) / average;
    let status = "Normal";

    if (deviation >= 0.25) {
      status = "High Anomaly";
    } else if (deviation <= -0.25) {
      status = "Low Anomaly";
    }

    results.push([outlet, sales, average, deviation, status]);
  }

  let sheet = ss.getSheetByName("Sales_Anomalies");

  if (!sheet) {
    sheet = ss.insertSheet("Sales_Anomalies");
  }

  sheet.clearContents();
  sheet.getRange(1, 1, results.length, 5).setValues(results);

  sheet.getRange("A1:E1")
    .setFontWeight("bold")
    .setBackground("#16A34A")
    .setFontColor("#FFFFFF");

  if (results.length > 1) {
    sheet.getRange(2, 2, results.length - 1, 2).setNumberFormat("#,##0.00");
    sheet.getRange(2, 4, results.length - 1, 1).setNumberFormat("0.00%");
  }

  sheet.autoResizeColumns(1, 5);
  sheet.setFrozenRows(1);

  Logger.log("Sales anomaly detection completed.");
  Logger.log("Outlets analysed: " + totals.size);
}


/* =========================================================
   10. TELEGRAM CHAT ID HELPER
   ========================================================= */

function getTelegramChatID() {
  const token = PropertiesService.getScriptProperties().getProperty("TELEGRAM_BOT_TOKEN");

  if (!token) {
    throw new Error("TELEGRAM_BOT_TOKEN not found in Script Properties.");
  }

  const url = "https://api.telegram.org/bot" + token + "/getUpdates";
  const response = UrlFetchApp.fetch(url, { muteHttpExceptions: true });
  const result = JSON.parse(response.getContentText());

  if (!result.ok) {
    throw new Error("Telegram API error: " + response.getContentText());
  }

  if (!result.result || result.result.length === 0) {
    Logger.log("No messages found. Open your Telegram bot and send /start.");
    return;
  }

  result.result.forEach(update => {
    const message = update.message;

    if (message && message.chat) {
      Logger.log("Chat ID: " + message.chat.id);
      Logger.log("Username: " + (message.chat.username || "Not available"));
    }
  });
}


/* =========================================================
   11. SEND TELEGRAM TEST MESSAGE
   ========================================================= */

function sendTelegramTestMessage() {
  const properties = PropertiesService.getScriptProperties();
  const token = properties.getProperty("TELEGRAM_BOT_TOKEN");
  const chatId = properties.getProperty("TELEGRAM_CHAT_ID");

  if (!token || !chatId) {
    throw new Error("Telegram token or Chat ID missing from Script Properties.");
  }

  const url = "https://api.telegram.org/bot" + token + "/sendMessage";

  const response = UrlFetchApp.fetch(url, {
    method: "post",
    contentType: "application/json",
    payload: JSON.stringify({
      chat_id: chatId,
      text: "Hello! BlinkIT AI-Powered Retail Sales Intelligence & Automation System is connected successfully."
    }),
    muteHttpExceptions: true
  });

  Logger.log("Telegram Status Code: " + response.getResponseCode());
  Logger.log(response.getContentText());

  if (response.getResponseCode() !== 200) {
    throw new Error("Telegram test message failed.");
  }
}


/* =========================================================
   12. SEND AI REPORT TO TELEGRAM
   ========================================================= */

function sendAISalesReportToTelegram() {
  const properties = PropertiesService.getScriptProperties();
  const token = properties.getProperty("TELEGRAM_BOT_TOKEN");
  const chatId = properties.getProperty("TELEGRAM_CHAT_ID");

  if (!token || !chatId) {
    throw new Error("Telegram credentials missing in Script Properties.");
  }

  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName("AI_Sales_Report");

  if (!sheet) {
    throw new Error("AI_Sales_Report sheet not found.");
  }

  const data = sheet.getDataRange().getDisplayValues();

  const report = data
    .map(row => row.filter(cell => cell !== "").join(" | "))
    .filter(line => line.trim() !== "")
    .join("\n")
    .trim();

  if (!report) {
    throw new Error("AI Sales Report is empty.");
  }

  const url = "https://api.telegram.org/bot" + token + "/sendMessage";
  const chunkSize = 3500;
  const chunks = [];

  for (let i = 0; i < report.length; i += chunkSize) {
    chunks.push(report.substring(i, i + chunkSize));
  }

  chunks.forEach((chunk, index) => {
    const text = chunks.length > 1
      ? "AI SALES REPORT (" + (index + 1) + "/" + chunks.length + ")\n\n" + chunk
      : chunk;

    const response = UrlFetchApp.fetch(url, {
      method: "post",
      contentType: "application/json",
      payload: JSON.stringify({
        chat_id: chatId,
        text: text
      }),
      muteHttpExceptions: true
    });

    const result = JSON.parse(response.getContentText());

    Logger.log("AI report message " + (index + 1) + " status: " + response.getResponseCode());

    if (response.getResponseCode() !== 200 || !result.ok) {
      throw new Error("Telegram AI report error: " + response.getContentText());
    }
  });

  Logger.log("AI Sales Report sent successfully.");
}


/* =========================================================
   13. SEND ANOMALY SUMMARY TO TELEGRAM
   ========================================================= */

function sendSalesAnomaliesToTelegram() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName("Sales_Anomalies");

  if (!sheet) {
    throw new Error("Sales_Anomalies sheet not found.");
  }

  const properties = PropertiesService.getScriptProperties();
  const token = properties.getProperty("TELEGRAM_BOT_TOKEN");
  const chatId = properties.getProperty("TELEGRAM_CHAT_ID");

  if (!token || !chatId) {
    throw new Error("Telegram credentials missing in Script Properties.");
  }

  const lastRow = sheet.getLastRow();

  if (lastRow < 2) {
    throw new Error("No anomaly data found.");
  }

  const rows = sheet.getRange(2, 1, lastRow - 1, 5).getValues();

  let normal = 0;
  let low = 0;
  let high = 0;
  const anomalyLines = [];

  rows.forEach(row => {
    const outlet = row[0];
    const sales = Number(row[1]);
    const deviation = Number(row[3]);
    const status = String(row[4]);

    if (status === "Normal") normal++;

    if (status === "Low Anomaly") {
      low++;
      anomalyLines.push(
        "🔻 " + outlet + ": ₹" +
        sales.toLocaleString("en-IN", { maximumFractionDigits: 2 }) +
        " | Deviation: " + (deviation * 100).toFixed(2) + "%"
      );
    }

    if (status === "High Anomaly") {
      high++;
      anomalyLines.push(
        "🔺 " + outlet + ": ₹" +
        sales.toLocaleString("en-IN", { maximumFractionDigits: 2 }) +
        " | Deviation: +" + (deviation * 100).toFixed(2) + "%"
      );
    }
  });

  let message =
    "🚨 BLINKIT SALES ANOMALIES SUMMARY\n\n" +
    "Total Outlets: " + rows.length + "\n" +
    "Normal Outlets: " + normal + "\n" +
    "Low Anomalies: " + low + "\n" +
    "High Anomalies: " + high + "\n\n";

  message += anomalyLines.length
    ? "⚠️ OUTLETS NEEDING ATTENTION\n\n" + anomalyLines.join("\n")
    : "✅ No anomalous outlets detected.";

  message +=
    "\n\nMethod: Outlet total sales are compared with the average total sales across outlets in the combined dataset. This is a cross-sectional comparison, not time-series anomaly detection.";

  message +=
    "\n\nDataset note: Combined data includes original historical records and simulated synthetic records. Synthetic records are not actual live Blinkit transactions.";

  const url = "https://api.telegram.org/bot" + token + "/sendMessage";

  const response = UrlFetchApp.fetch(url, {
    method: "post",
    contentType: "application/json",
    payload: JSON.stringify({
      chat_id: chatId,
      text: message
    }),
    muteHttpExceptions: true
  });

  Logger.log("Anomaly Telegram Status: " + response.getResponseCode());
  Logger.log(response.getContentText());

  if (response.getResponseCode() !== 200) {
    throw new Error("Failed to send anomaly summary to Telegram.");
  }

  Logger.log("Sales Anomalies summary sent successfully.");
}


/* =========================================================
   14. SEND DASHBOARD CHARTS TO TELEGRAM
   ========================================================= */

function sendDashboardChartsToTelegram() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName("Sales_Dashboard");

  if (!sheet) {
    throw new Error("Sales_Dashboard sheet not found.");
  }

  const properties = PropertiesService.getScriptProperties();
  const token = properties.getProperty("TELEGRAM_BOT_TOKEN");
  const chatId = properties.getProperty("TELEGRAM_CHAT_ID");

  if (!token || !chatId) {
    throw new Error("Telegram credentials missing in Script Properties.");
  }

  const charts = sheet.getCharts();

  if (charts.length < 2) {
    throw new Error("Expected 2 dashboard charts, but found " + charts.length + ". Run createSalesDashboard() first.");
  }

  const sortedCharts = charts.sort((a, b) =>
    a.getContainerInfo().getAnchorRow() - b.getContainerInfo().getAnchorRow()
  );

  const chartDetails = [
    {
      name: "Outlet-wise Sales",
      caption: "📊 BLINKIT DASHBOARD - OUTLET-WISE SALES"
    },
    {
      name: "Category-wise Sales",
      caption: "📊 BLINKIT DASHBOARD - CATEGORY-WISE SALES"
    }
  ];

  const url = "https://api.telegram.org/bot" + token + "/sendPhoto";

  for (let i = 0; i < 2; i++) {
    const imageBlob = sortedCharts[i]
      .getAs("image/png")
      .setName(chartDetails[i].name + ".png");

    const response = UrlFetchApp.fetch(url, {
      method: "post",
      payload: {
        chat_id: chatId,
        photo: imageBlob,
        caption: chartDetails[i].caption
      },
      muteHttpExceptions: true
    });

    Logger.log(chartDetails[i].name + " Telegram Status: " + response.getResponseCode());

    const result = JSON.parse(response.getContentText());

    if (response.getResponseCode() !== 200 || !result.ok) {
      throw new Error("Telegram chart error: " + response.getContentText());
    }
  }

  Logger.log("All dashboard charts sent successfully.");
}


/* =========================================================
   15. GENERATE DAILY SYNTHETIC SALES DATA
   Adds up to 50 rows per calendar day.
   Uses a script lock to reduce overlapping executions.
   ========================================================= */

function generateDailySyntheticSalesData() {
  const lock = LockService.getScriptLock();

  if (!lock.tryLock(30000)) {
    throw new Error("Another script execution is running. Try again shortly.");
  }

  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const sourceSheet = ss.getSheetByName("Raw_Data");
    const targetSheet = ss.getSheetByName("Daily_Simulated_Data");

    if (!sourceSheet || !targetSheet) {
      throw new Error("Raw_Data or Daily_Simulated_Data sheet not found.");
    }

    const sourceData = sourceSheet.getDataRange().getValues();
    const targetData = targetSheet.getDataRange().getValues();

    if (sourceData.length < 2 || targetData.length < 1) {
      throw new Error("Source data or target headers are missing.");
    }

    const sourceHeaders = sourceData[0].map(h => String(h).trim());
    const targetHeaders = targetData[0].map(h => String(h).trim());

    const sourceHeaderMap = {};
    sourceHeaders.forEach((header, index) => {
      sourceHeaderMap[header] = index;
    });

    const targetHeaderMap = {};
    targetHeaders.forEach((header, index) => {
      targetHeaderMap[header] = index;
    });

    const requiredTargetHeaders = [
      "S.No",
      "Sales",
      "Transaction ID",
      "Sales Date"
    ];

    requiredTargetHeaders.forEach(header => {
      if (targetHeaderMap[header] === undefined) {
        throw new Error("Missing column in Daily_Simulated_Data: " + header);
      }
    });

    const salesSourceIndex = sourceHeaderMap["Sales"];

    if (salesSourceIndex === undefined) {
      throw new Error("Sales column not found in Raw_Data.");
    }

    const timeZone = Session.getScriptTimeZone();
    const today = new Date();
    const todayKey = Utilities.formatDate(today, timeZone, "yyyy-MM-dd");
    const idDate = todayKey.replace(/-/g, "");

    let todayCount = 0;
    let maxTodaySequence = 0;

    for (let i = 1; i < targetData.length; i++) {
      const dateValue = targetData[i][targetHeaderMap["Sales Date"]];
      let rowDateKey = "";

      if (dateValue instanceof Date && !isNaN(dateValue.getTime())) {
        rowDateKey = Utilities.formatDate(dateValue, timeZone, "yyyy-MM-dd");
      } else if (dateValue !== "" && dateValue !== null) {
        const parsedDate = new Date(dateValue);
        if (!isNaN(parsedDate.getTime())) {
          rowDateKey = Utilities.formatDate(parsedDate, timeZone, "yyyy-MM-dd");
        }
      }

      if (rowDateKey === todayKey) {
        todayCount++;

        const transactionId = String(
          targetData[i][targetHeaderMap["Transaction ID"]] || ""
        );

        const match = transactionId.match(/^SYN-(\d{8})-(\d+)$/);

        if (match && match[1] === idDate) {
          maxTodaySequence = Math.max(maxTodaySequence, Number(match[2]));
        }
      }
    }

    const dailyTarget = 50;
    const recordsToGenerate = dailyTarget - todayCount;

    if (recordsToGenerate <= 0) {
      Logger.log("Today's target of 50 synthetic records has already been reached.");
      return;
    }

    const baseRows = sourceData.slice(1);
    const newRecords = [];
    const startingNumber = targetSheet.getLastRow() + 1;

    for (let i = 0; i < recordsToGenerate; i++) {
      const randomIndex = Math.floor(Math.random() * baseRows.length);
      const baseRow = baseRows[randomIndex];

      const newRow = targetHeaders.map(columnName => {
        if (columnName === "S.No") {
          return startingNumber + i;
        }

        if (columnName === "Transaction ID") {
          const sequence = maxTodaySequence + i + 1;
          return "SYN-" + idDate + "-" + String(sequence).padStart(3, "0");
        }

        if (columnName === "Sales Date") {
          return today;
        }

        if (columnName === "Sales") {
          const originalSales = Number(baseRow[salesSourceIndex]) || 0;
          const variation = 0.85 + Math.random() * 0.30;
          return Number((originalSales * variation).toFixed(2));
        }

        const sourceIndex = sourceHeaderMap[columnName];
        return sourceIndex === undefined ? "" : baseRow[sourceIndex];
      });

      newRecords.push(newRow);
    }

    const startRow = targetSheet.getLastRow() + 1;

    targetSheet
      .getRange(startRow, 1, newRecords.length, targetHeaders.length)
      .setValues(newRecords);

    targetSheet
      .getRange(
        startRow,
        targetHeaderMap["Sales Date"] + 1,
        newRecords.length,
        1
      )
      .setNumberFormat("dd-MMM-yyyy");

    Logger.log("Today's date: " + todayKey);
    Logger.log("New synthetic records added: " + newRecords.length);
    Logger.log("Today's total synthetic records: " + (todayCount + newRecords.length));
    Logger.log("Synthetic data generation completed.");
  } finally {
    lock.releaseLock();
  }
}


/* =========================================================
   16. REFRESH COMBINED SALES DATA
   Combines Raw_Data and Daily_Simulated_Data.
   Raw_Data is never edited.
   ========================================================= */

function refreshCombinedSalesData() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();

  const rawSheet = ss.getSheetByName("Raw_Data");
  const simulatedSheet = ss.getSheetByName("Daily_Simulated_Data");

  if (!rawSheet || !simulatedSheet) {
    throw new Error("Raw_Data or Daily_Simulated_Data sheet not found.");
  }

  let combinedSheet = ss.getSheetByName("Combined_Sales_Data");

  if (!combinedSheet) {
    combinedSheet = ss.insertSheet("Combined_Sales_Data");
  }

  const rawData = rawSheet.getDataRange().getValues();
  const simulatedData = simulatedSheet.getDataRange().getValues();

  if (rawData.length < 1 || simulatedData.length < 1) {
    throw new Error("Source sheet headers are missing.");
  }

  const headers = simulatedData[0].map(h => String(h).trim());
  const rawHeaders = rawData[0].map(h => String(h).trim());

  const rawHeaderMap = {};
  rawHeaders.forEach((header, index) => {
    rawHeaderMap[header] = index;
  });

  const combinedData = [headers];

  // Original historical records. Extra columns such as Transaction ID
  // and Sales Date remain blank because they do not exist in Raw_Data.
  for (let i = 1; i < rawData.length; i++) {
    const newRow = headers.map(columnName => {
      const sourceIndex = rawHeaderMap[columnName];
      return sourceIndex === undefined ? "" : rawData[i][sourceIndex];
    });

    combinedData.push(newRow);
  }

  // Append all simulated records.
  for (let i = 1; i < simulatedData.length; i++) {
    combinedData.push(simulatedData[i]);
  }

  combinedSheet.clearContents();

  combinedSheet
    .getRange(1, 1, combinedData.length, headers.length)
    .setValues(combinedData);

  combinedSheet.setFrozenRows(1);

  Logger.log("Original records: " + (rawData.length - 1));
  Logger.log("Simulated records: " + (simulatedData.length - 1));
  Logger.log("Total combined records: " + (combinedData.length - 1));
  Logger.log("Combined Sales Data refreshed successfully.");
}


/* =========================================================
   17. MASTER DAILY AUTOMATION FUNCTION
   Set the daily time-driven trigger on THIS function only.
   ========================================================= */

function runDailyBlinkITReport() {
  Logger.log("===== DAILY BLINKIT AUTOMATION STARTED =====");

  // STEP 1: Add today's synthetic records (up to 50 per day).
  generateDailySyntheticSalesData();
  Logger.log("STEP 1 completed: synthetic data generation.");

  // STEP 2: Rebuild combined dataset.
  refreshCombinedSalesData();
  Logger.log("STEP 2 completed: combined dataset refreshed.");

  // STEP 3: Rebuild outlet/category analysis.
  saveSalesAnalysis();
  Logger.log("STEP 3 completed: sales analysis refreshed.");

  // STEP 4: Rebuild business insights.
  generateSalesInsights();
  Logger.log("STEP 4 completed: sales insights refreshed.");

  // STEP 5: Rebuild dashboard charts.
  createSalesDashboard();
  Logger.log("STEP 5 completed: dashboard refreshed.");

  // STEP 6: Generate Gemini AI report.
  generateAISalesReport();
  Logger.log("STEP 6 completed: AI report generated.");

  // STEP 7: Detect outlet-level anomalies.
  detectSalesAnomalies();
  Logger.log("STEP 7 completed: anomaly detection.");

  // STEP 8: Send AI report to Telegram.
  sendAISalesReportToTelegram();
  Logger.log("STEP 8 completed: AI report sent to Telegram.");

  // STEP 9: Send anomaly summary to Telegram.
  sendSalesAnomaliesToTelegram();
  Logger.log("STEP 9 completed: anomaly summary sent to Telegram.");

  // STEP 10: Send refreshed dashboard charts to Telegram.
  sendDashboardChartsToTelegram();
  Logger.log("STEP 10 completed: dashboard charts sent to Telegram.");

  Logger.log("===== DAILY BLINKIT AUTOMATION COMPLETED SUCCESSFULLY =====");
}







