const BASE_URL = "https://community-ai-backend-631639319596.us-central1.run.app";
export const EXECUTE_URL = `${BASE_URL}/execute`;
export const ANALYZE_URL = `${BASE_URL}/analyze-local`;
export const RESULT_URL = (jobId) => `${BASE_URL}/result/${jobId}`;