# Implementation Plan - Support Async Backend Job Pipeline

The game debugger backend has transitioned from a synchronous log analysis API to an asynchronous, job-based pipeline. When requesting analysis, the backend returns a `job_id` instead of the analysis results directly. The frontend must poll a status/result endpoint until the job is completed.

This plan details how we will implement this polling mechanism and map the new API response structure.

## Proposed Changes

### 1. API Configuration Update

#### [MODIFY] [api.js](file:///c:/React%20Native/gameDebugger/src/config/api.js)
- Add a helper function `RESULT_URL(jobId)` that points to `${BASE_URL}/result/${jobId}` to check the status and retrieve results of an analysis job.

---

### 2. Polling and Format Mapping Implementation

#### [MODIFY] [AnalyzeScreen.js](file:///c:/React%20Native/gameDebugger/src/screens/AnalyzeScreen.js)
- Update `fetchLogAnalysis` to perform the following:
  1. POST to `ANALYZE_URL` to receive `{ "job_id": "..." }`.
  2. Implement a polling loop using a `setInterval` or `setTimeout` backoff that checks `RESULT_URL(jobId)` every 5 seconds.
  3. During polling, update the loading status text in the UI (e.g., "PIPELINE PROCESSING (POLL #3)...") to keep the user informed.
  4. Implement a polling timeout (e.g., 300 seconds) after which it falls back to mock data.
  5. Once the job succeeds (HTTP 200), retrieve the `{ actions: [...] }` payload.
  6. Map the completed `actions` format into the frontend's expected layout:
     - Map `incident_title` and `implication_analysis` into `description`.
     - Map `simulated_code_patch` into `recommended_action`.
     - Map `jira_title` to `jira_ticket.title`.
     - Map `severity` to lowercase (e.g. "Critical" -> "critical").
     - Store the original action payload so it can be sent directly to the `/execute` endpoint.
- Update `executeApprovedPlan` to:
  - Extract the stored original action payloads and send them to the `/execute` API.
  - Fall back to standard payload structure if mock data is used.

## Verification Plan

### Manual Verification
1. Open the Android emulator and launch the app.
2. Tap "INITIALIZE SCAN" to enter the Analyze screen.
3. Tap "ANALYZE SERVER LOGS" and verify that:
   - The app makes the POST request and retrieves a `job_id`.
   - The UI shows "PROCESSING LOGS..." with active poll counts.
   - The polling continues until the backend returns HTTP 200.
   - The final incidents are mapped correctly and rendered in the "NEXUS" glassmorphism layout.
4. Tap "APPROVE & EXECUTE" and verify that the fixes are applied successfully.
