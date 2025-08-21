import { RequestHandler } from "express";

// Simple alarms endpoint that always returns 200
export const handleSimpleAlarms: RequestHandler = (req, res) => {
  console.log('Simple alarms endpoint called');
  res.status(200).json({
    alarms: [],
    total_count: 0,
    error: "Database not available - using simplified response",
    timestamp: new Date().toISOString()
  });
};

// Simple unit alarms endpoint
export const handleSimpleUnitAlarms: RequestHandler = (req, res) => {
  console.log('Simple unit alarms endpoint called');
  const unitId = req.params.unitId;
  res.status(200).json({
    unit_id: unitId,
    alarms: [],
    total_count: 0,
    error: "Database not available - using simplified response",
    timestamp: new Date().toISOString()
  });
};

// Simple unit KPIs endpoint
export const handleSimpleUnitKPIs: RequestHandler = (req, res) => {
  console.log('Simple unit KPIs endpoint called');
  const unitId = req.params.unitId;
  res.status(200).json({
    unit_id: unitId,
    period: "7D",
    kpis: {
      utilization: 0,
      availability: 0,
      mtbf: 0
    },
    raw_data: [],
    timestamp: new Date().toISOString(),
    error: "Database connection failed - showing default values",
    details: "Database not available - using simplified response"
  });
};

// Simple unit status endpoint
export const handleSimpleUnitStatus: RequestHandler = (req, res) => {
  console.log('Simple unit status endpoint called');
  const unitId = req.params.unitId;
  res.status(200).json({
    unit_id: unitId,
    status: {
      status: "functional",
      last_update: "No data",
      current_state: "unknown",
      hydraulic_pressure: { value: 245, unit: "bar", status: "normal" },
      vacuum_pressure: { value: -0.85, unit: "bar", status: "normal" },
      oil_temperature: { value: 42, unit: "°C", status: "normal" },
      battery_level: { value: 87, unit: "%", status: "normal" }
    },
    timestamp: new Date().toISOString(),
    error: "Database not available - using simplified response"
  });
};

// Simple KPI trends endpoint
export const handleSimpleKPITrends: RequestHandler = (req, res) => {
  console.log('Simple KPI trends endpoint called');
  const unitId = req.params.unitId;
  const period = req.query.period || '7D';
  const metric = req.query.metric || 'utilization';
  
  res.status(200).json({
    unit_id: unitId,
    period,
    metric,
    trends: [],
    error: "Failed to connect to MySQL database: Database not available",
    debug_info: {
      unit_id: unitId,
      period,
      metric,
      data_source: "simplified_response"
    },
    timestamp: new Date().toISOString()
  });
};

// Test endpoint
export const handleTest: RequestHandler = (req, res) => {
  console.log('Test endpoint called');
  res.status(200).json({ 
    message: "Test endpoint working", 
    timestamp: new Date().toISOString() 
  });
};

// Health endpoint
export const handleSimpleHealth: RequestHandler = (req, res) => {
  console.log('Simple health endpoint called');
  res.status(200).json({
    status: "healthy",
    message: "Simplified Node.js backend - guaranteed 200 responses",
    timestamp: new Date().toISOString()
  });
};
