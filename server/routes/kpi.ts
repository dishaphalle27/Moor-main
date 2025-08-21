import { RequestHandler } from "express";
import { queryDatabase } from "../config/database";

interface KPITrend {
  date: string;
  value: number;
  timestamp: number;
}

interface KPIResponse {
  unit_id: string;
  period: string;
  metric: string;
  trends: KPITrend[];
  timestamp: string;
  debug_info?: any;
}

interface KPIData {
  utilization: number;
  availability: number;
  mtbf: number;
}

interface UnitKPIResponse {
  unit_id: string;
  period: string;
  kpis: KPIData;
  raw_data: any[];
  timestamp: string;
}

// KPI Trends endpoint for graphs
export const handleUnitKPITrends: RequestHandler = async (req, res) => {
  try {
    const unitId = parseInt(req.params.unitId);
    const period = req.query.period as string || '7D';
    const metric = req.query.metric as string || 'utilization';

    let days_back = 7;
    let hours_back = 0;

    if (period === '1D') {
      days_back = 1;
      hours_back = 24;
    } else if (period === '7D') {
      days_back = 7;
      hours_back = 0;
    } else if (period === '1M') {
      days_back = 30;
      hours_back = 0;
    }

    const metric_mapping: Record<string, string> = {
      'utilization': 'kpi_unit_utilisation',
      'availability': 'kpi_unit_availability',
      'mtbf': 'MTBF'
    };

    const db_metric_name = metric_mapping[metric] || metric;
    const asset_id = unitId;

    let query: string;
    let queryParams: any[];

    if (hours_back > 0) {
      // Hourly data for 1D period
      query = `
        SELECT
          r.kpi_result,
          r.created_at,
          d.kpi_name
        FROM kpi_results r
        JOIN kpi_dim d ON r.kpi_id = d.id
        WHERE r.asset_id = ?
          AND d.kpi_name = ?
          AND r.created_at >= DATE_SUB(NOW(), INTERVAL ? HOUR)
        ORDER BY r.created_at ASC
      `;
      queryParams = [asset_id, db_metric_name, hours_back];
    } else {
      // Daily aggregated data for 7D and 1M periods
      query = `
        SELECT
          AVG(r.kpi_result) AS kpi_result,
          DATE(r.created_at) AS created_at,
          d.kpi_name
        FROM kpi_results r
        JOIN kpi_dim d ON r.kpi_id = d.id
        WHERE r.asset_id = ?
          AND d.kpi_name = ?
          AND r.created_at >= DATE_SUB(NOW(), INTERVAL ? DAY)
        GROUP BY DATE(r.created_at), d.kpi_name
        ORDER BY created_at ASC
      `;
      queryParams = [asset_id, db_metric_name, days_back];
    }

    const results = await queryDatabase("cc_dw", query, queryParams);

    if (!results || results.length === 0) {
      return res.status(200).json({
        unit_id: unitId.toString(),
        period,
        metric,
        trends: [],
        message: `No real data found for ${db_metric_name} in the last ${period}`,
        debug_info: {
          asset_id,
          db_metric_name,
          query_type: hours_back > 0 ? "hourly" : "daily"
        },
        timestamp: new Date().toISOString()
      } as KPIResponse);
    }

    const trend_data: KPITrend[] = results.map(row => {
      let created_at = row.created_at;
      let dt: Date;

      if (typeof created_at === 'string') {
        if (hours_back > 0) {
          dt = new Date(created_at);
        } else {
          dt = created_at.includes(' ') ? new Date(created_at) : new Date(created_at + 'T00:00:00');
        }
      } else {
        dt = new Date(created_at);
      }

      return {
        date: dt.toISOString(),
        value: parseFloat(row.kpi_result || 0),
        timestamp: Math.floor(dt.getTime() / 1000)
      };
    }).filter(item => !isNaN(item.value));

    const response: KPIResponse = {
      unit_id: unitId.toString(),
      period,
      metric,
      trends: trend_data,
      timestamp: new Date().toISOString(),
      debug_info: {
        raw_results_count: results.length,
        processed_trends_count: trend_data.length,
        query_type: hours_back > 0 ? "hourly" : "daily"
      }
    };

    return res.status(200).json(response);

  } catch (error) {
    console.error('Failed to load KPI trends:', error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';

    return res.status(200).json({
      trends: [],
      error: `Failed to connect to MySQL database: ${errorMessage}`,
      debug_info: {
        unit_id: req.params.unitId,
        period: req.query.period || '7D',
        metric: req.query.metric || 'utilization'
      }
    });
  }
};

// Unit KPIs endpoint for current values
export const handleUnitKPIs: RequestHandler = async (req, res) => {
  try {
    const unitId = parseInt(req.params.unitId);
    const asset_id = unitId;

    const query = `
      SELECT
        r.kpi_result,
        r.asset_id,
        r.created_at,
        d.kpi_name,
        d.description AS kpi_description,
        u.unit AS unit_type,
        u.description AS unit_description,
        ROW_NUMBER() OVER (PARTITION BY d.kpi_name ORDER BY r.created_at DESC) AS rn
      FROM kpi_results r
      JOIN kpi_dim d ON r.kpi_id = d.id
      JOIN kpi_unit_dim u ON d.kpi_unit_id = u.id
      WHERE r.asset_id = ?
    `;

    const all_results = await queryDatabase("cc_dw", query, [asset_id]);

    // Get latest value for each KPI type
    const result: any[] = [];
    const seen_kpis = new Set<string>();

    for (const row of all_results) {
      const kpi_name = row.kpi_name || '';
      if (!seen_kpis.has(kpi_name)) {
        result.push(row);
        seen_kpis.add(kpi_name);
      }
    }

    const kpis: KPIData = {
      utilization: 0,
      availability: 0,
      mtbf: 0
    };

    for (const row of result) {
      const kpi_name = String(row.kpi_name || '');
      const kpi_value = parseFloat(row.kpi_result || 0) || 0;

      if (kpi_name === 'kpi_unit_utilisation') {
        kpis.utilization = kpi_value;
      } else if (kpi_name === 'kpi_unit_availability') {
        kpis.availability = kpi_value;
      } else if (kpi_name === 'MTBF') {
        kpis.mtbf = kpi_value;
      }
    }

    const response: UnitKPIResponse = {
      unit_id: unitId.toString(),
      period: "7D",
      kpis,
      raw_data: result,
      timestamp: new Date().toISOString()
    };

    return res.status(200).json(response);

  } catch (error) {
    console.error('Failed to load unit KPIs:', error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    return res.status(200).json({
      error: "Database connection failed",
      details: errorMessage
    });
  }
};

// Test database connection
export const handleTestDatabase: RequestHandler = async (req, res) => {
  const results: Record<string, string> = {};

  // Test cc_dw database
  try {
    const test_query = "SELECT COUNT(*) as count FROM kpi_results LIMIT 1";
    const result = await queryDatabase("cc_dw", test_query);
    results.cc_dw = result.length > 0
      ? `Connected - Found ${result[0].count} KPI records`
      : "Connected - No records found";
  } catch (error) {
    results.cc_dw = `Error: ${error instanceof Error ? error.message : 'Unknown error'}`;
  }

  // Test cc_landing database
  try {
    const test_query = "SELECT COUNT(*) as count FROM data_alarms LIMIT 1";
    const result = await queryDatabase("cc_landing", test_query);
    results.cc_landing = result.length > 0
      ? `Connected - Found ${result[0].count} alarm records`
      : "Connected - No records found";
  } catch (error) {
    results.cc_landing = `Error: ${error instanceof Error ? error.message : 'Unknown error'}`;
  }

  res.json({
    database_connections: results,
    timestamp: new Date().toISOString()
  });
};

// Health check
export const handleHealthCheck: RequestHandler = async (req, res) => {
  res.json({
    status: "healthy",
    message: "Node.js backend with real MySQL database (no mock data)",
    timestamp: new Date().toISOString()
  });
};
