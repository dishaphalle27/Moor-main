import "dotenv/config";
import express from "express";
import cors from "cors";
import { handleDemo } from "./routes/demo";
import {
  handleUnitKPITrends,
  handleUnitKPIs,
  handleTestDatabase,
  handleHealthCheck
} from "./routes/kpi";
import {
  handleGetAlarms,
  handleGetUnitAlarms,
  handleAcknowledgeAlarm
} from "./routes/alarms";
import { handleGetUnitStatus } from "./routes/unit-status";

export function createServer() {
  const app = express();

  // Middleware
  app.use(cors());
  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));

  // Example API routes
  app.get("/api/ping", (_req, res) => {
    const ping = process.env.PING_MESSAGE ?? "ping";
    res.json({ message: ping });
  });

  app.get("/api/demo", handleDemo);

  // Test endpoint to verify server works
  app.get("/api/test", (req, res) => {
    res.status(200).json({ message: "Test endpoint working", timestamp: new Date().toISOString() });
  });

  // Real MySQL-backed API routes (no mock data)
  app.get("/api/health", handleHealthCheck);
  app.get("/api/test-db", handleTestDatabase);
  app.get("/api/units/:unitId/kpi-trends", handleUnitKPITrends);
  app.get("/api/units/:unitId/kpis", handleUnitKPIs);
  app.get("/api/units/:unitId/status", handleGetUnitStatus);
  app.get("/api/units/:unitId/alarms", handleGetUnitAlarms);
  app.get("/api/alarms", handleGetAlarms);
  app.post("/api/alarms/:alarmId/acknowledge", handleAcknowledgeAlarm);

  // Error handling middleware - ensure all errors return 200 with error info
  app.use((error: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
    console.error('Express error handler:', error);
    if (!res.headersSent) {
      res.status(200).json({
        error: error.message || 'Unknown server error',
        endpoint: req.path,
        timestamp: new Date().toISOString()
      });
    }
  });

  return app;
}
