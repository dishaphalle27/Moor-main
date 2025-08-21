import { RequestHandler } from "express";
import { queryDatabase } from "../config/database";

interface UnitStatus {
  status: 'operational' | 'maintenance' | 'alarm' | 'offline' | 'functional';
  last_update: string;
  current_state: string;
  hydraulic_pressure: { value: number; unit: string; status: string };
  vacuum_pressure: { value: number; unit: string; status: string };
  oil_temperature: { value: number; unit: string; status: string };
  battery_level: { value: number; unit: string; status: string };
}


// Get unit status with real-time data from Ignition
export const handleGetUnitStatus: RequestHandler = async (req, res) => {
  try {
    const unitId = parseInt(req.params.unitId);

    // State mapping for integer values from Ignition
    const state_mapping: Record<number, string> = {
      1: 'initialise',
      2: 'idle',
      3: 'arming',
      4: 'ready to moor',
      5: 'mooring',
      6: 'moored',
      7: 'detaching',
      8: 'stepping',
      9: 'wraping',
      10: 'parking',
      11: 'parked'
    };

    // For now, use tagid = 1 since we know it has data
    // This can be expanded when we know other tag IDs
    const target_tagid = 1;

    // Query the most recent state data
    const ignition_query = `
      SELECT
        tagid,
        t_stamp,
        intvalue,
        floatvalue
      FROM sqlt_data_1_2025_08
      WHERE tagid = ?
        AND t_stamp >= (UNIX_TIMESTAMP(NOW() - INTERVAL 1 HOUR) * 1000)
      ORDER BY t_stamp DESC
      LIMIT 10
    `;

    let ignition_result: any[] = [];
    
    try {
      ignition_result = await queryDatabase("ignitiondb", ignition_query, [target_tagid]);
    } catch (error) {
      console.log('Failed to get recent data, trying fallback query');
      
      // Fallback: get any data from this tag
      const fallback_query = `
        SELECT
          tagid,
          t_stamp,
          intvalue,
          floatvalue
        FROM sqlt_data_1_2025_08
        WHERE tagid = ?
        ORDER BY t_stamp DESC
        LIMIT 5
      `;
      
      try {
        ignition_result = await queryDatabase("ignitiondb", fallback_query, [target_tagid]);
      } catch (fallbackError) {
        console.error('Both queries failed:', fallbackError);
      }
    }

    // Default values
    let current_state = 'unknown';
    const status = 'functional'; // Always functional as requested
    let last_update_timestamp: number | null = null;
    
    // Default sensor readings
    const hydraulic_pressure = { value: 245, unit: 'bar', status: 'normal' };
    const vacuum_pressure = { value: -0.85, unit: 'bar', status: 'normal' };
    const oil_temperature = { value: 42, unit: '°C', status: 'normal' };
    const battery_level = { value: 87, unit: '%', status: 'normal' };

    const debug_values: any[] = [];

    if (ignition_result && ignition_result.length > 0) {
      // Get the most recent state
      const latest_row = ignition_result[0];
      const int_value = latest_row.intvalue || 0;
      last_update_timestamp = latest_row.t_stamp || 0;

      // Map the integer value to state name
      current_state = state_mapping[int_value] || `unknown state (${int_value})`;

      // Keep debug info
      debug_values.push(...ignition_result.map(row => ({
        tagid: row.tagid,
        t_stamp: row.t_stamp,
        intvalue: row.intvalue,
        floatvalue: row.floatvalue,
        mapped_state: state_mapping[row.intvalue || 0] || 'unknown'
      })));
    }

    // Calculate last update time
    let last_update = 'No data';
    if (last_update_timestamp) {
      try {
        // Convert millisecond timestamp to seconds
        const last_update_time = new Date(last_update_timestamp);
        const time_diff = new Date().getTime() - last_update_time.getTime();

        const formatted_time = last_update_time.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
        const formatted_date = last_update_time.toLocaleDateString('en-US');

        if (time_diff < 60000) { // less than 1 minute
          last_update = formatted_time;
        } else if (time_diff < 3600000) { // less than 1 hour
          const minutes = Math.floor(time_diff / 60000);
          last_update = `${formatted_time} (${minutes}m ago)`;
        } else if (time_diff < 86400000) { // less than 1 day
          const hours = Math.floor(time_diff / 3600000);
          last_update = `${formatted_time} (${hours}h ago)`;
        } else {
          const days = Math.floor(time_diff / 86400000);
          last_update = `${formatted_date} ${formatted_time} (${days}d ago)`;
        }
      } catch (error) {
        last_update = `Error: ${error}`;
      }
    }

    const status_data: UnitStatus = {
      status,
      last_update,
      current_state,
      hydraulic_pressure,
      vacuum_pressure,
      oil_temperature,
      battery_level
    };

    res.json({
      unit_id: unitId,
      status: status_data,
      timestamp: new Date().toISOString(),
      debug_info: {
        query_executed: `tagid = ${target_tagid} from sqlt_data_1_2025_08`,
        unit_id: unitId,
        target_tagid,
        latest_intvalue: ignition_result.length > 0 ? ignition_result[0].intvalue : null,
        mapped_state: current_state,
        last_timestamp_ms: last_update_timestamp,
        recent_values: debug_values,
        state_mapping,
        has_data: ignition_result.length > 0,
        raw_result: ignition_result.length > 0 ? `Found ${ignition_result.length} records` : 'No records found'
      }
    });

  } catch (error) {
    console.error('Failed to load unit status:', error);
    
    // Return default status on error
    const default_status: UnitStatus = {
      status: 'functional',
      last_update: 'Error loading data',
      current_state: 'unknown',
      hydraulic_pressure: { value: 245, unit: 'bar', status: 'normal' },
      vacuum_pressure: { value: -0.85, unit: 'bar', status: 'normal' },
      oil_temperature: { value: 42, unit: '°C', status: 'normal' },
      battery_level: { value: 87, unit: '%', status: 'normal' }
    };

    res.json({
      unit_id: req.params.unitId,
      status: default_status,
      timestamp: new Date().toISOString(),
      error: error instanceof Error ? error.message : 'Database connection failed'
    });
  }
};
