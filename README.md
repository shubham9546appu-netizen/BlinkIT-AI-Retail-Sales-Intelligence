# BlinkIT AI-Powered Retail Sales Intelligence & Automation System

An AI-powered retail sales analytics and automation project built using Google Sheets, Google Apps Script, Gemini API, and Telegram Bot API.

## Project Overview

This project analyzes retail sales data, generates business insights, detects outlet-level sales anomalies, and automatically delivers AI-generated reports and dashboard charts through Telegram.

The system combines historical retail sales records with simulated daily records to demonstrate an automated sales intelligence workflow.

**Important:** This is an independent portfolio project. It does not use live BlinkIT internal systems or real-time BlinkIT transaction data.

## Dataset

- Original historical records: 8,523
- Simulated records in the demonstrated run: 50
- Combined records in the demonstrated run: 8,573
- Outlets analyzed: 10
- Product categories analyzed: 16

Simulated records are generated for demonstration and automation testing. They should not be interpreted as actual customer transactions.

## Technologies Used

- Google Sheets
- Google Apps Script (JavaScript)
- Gemini API
- Telegram Bot API

## Key Features

1. **Automated Data Generation:** Generates simulated daily retail sales records.
2. **Data Consolidation:** Combines historical and simulated records.
3. **Sales Analysis:** Analyzes sales performance by outlet and product category.
4. **Dashboard Generation:** Refreshes sales KPIs and charts in Google Sheets.
5. **AI-Powered Reporting:** Uses Gemini API to generate sales summaries and business insights.
6. **Anomaly Detection:** Identifies unusually low or high outlet sales using cross-sectional comparisons.
7. **Telegram Automation:** Sends AI reports, anomaly summaries, and dashboard charts to Telegram.
8. **Scheduled Execution:** Runs the main workflow using a time-driven Apps Script trigger.

## Project Workflow

Raw Historical Data  
→ Simulated Data Generation  
→ Combined Dataset  
→ Sales Analysis  
→ Business Insights  
→ Dashboard Refresh  
→ Gemini AI Report  
→ Outlet-Level Anomaly Detection  
→ Telegram Report and Chart Delivery

## Demonstrated Results

In one successful execution:

- 8,573 combined records were processed.
- 10 outlets and 16 product categories were analyzed.
- AI-generated sales reporting completed successfully.
- Outlet-level anomaly detection completed successfully.
- Reports and charts were delivered through Telegram.
- Scheduled automation was successfully executed.

## Anomaly Detection Method

The current implementation compares each outlet's total sales against the average sales across outlets.

It identifies unusually low or high outlet sales based on the configured threshold.

**Limitation:** This is cross-sectional outlet-level anomaly detection, not time-series anomaly detection.

## Setup and Configuration

1. Create a Google Sheet and open its Apps Script editor.
2. Add the project source code from `Code.gs`.
3. Configure the required Script Properties:
   - `GEMINI_API_KEY`
   - `TELEGRAM_BOT_TOKEN`
   - `TELEGRAM_CHAT_ID`
4. Keep all API credentials private. Never commit actual keys or tokens to GitHub.
5. Configure the required sheet names and permissions.
6. Run the connection tests and verify the individual project functions.
7. Configure a time-driven trigger for `runDailyBlinkITReport()`.

The project requires valid Gemini API and Telegram Bot API credentials.

## Security

API keys, bot tokens, chat IDs, and other sensitive credentials must be stored in Google Apps Script Script Properties and must never be committed to the repository.

## Project Limitations

- The dataset contains historical records and simulated additions.
- The project does not connect to live BlinkIT internal sales systems.
- Simulated records are for demonstration and testing.
- Anomaly detection currently compares outlet-level sales totals rather than historical time-series patterns.
- AI-generated insights should be reviewed before making business decisions.

## Author

**Shubham Kumar**

BCA Student | Aspiring Data Analyst

## Disclaimer

This project is developed for educational and portfolio demonstration purposes. BlinkIT is referenced only to describe the retail sales analysis project context. This is not an official BlinkIT product or affiliated system.
