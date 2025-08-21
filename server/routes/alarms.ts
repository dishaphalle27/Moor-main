import { RequestHandler } from "express";
import { queryDatabase } from "../config/database";

interface Alarm {
  id: string;
  unit: string;
  type: string;
  description: string;
  severity: 0 | 1 | 2 | 3 | 4;
  timestamp: string;
  duration: string;
  status: 'Active' | 'Acknowledged' | 'Cleared';
  uuid?: string;
  location?: string;
  category?: string;
}


// Get all alarms
export const handleGetAlarms: RequestHandler = async (req, res) => {
  try {
    const query = `
      SELECT
        a.uuid,
        a.alarm_id,
        a.eventtype,
        a.eventtime,
        a.eventtime_dt,
        a.inserted_at,
        d.source,
        d.priority,
        d.displaypath,
        d.location,
        d.category,
        d.site_id
      FROM data_alarms a
      LEFT JOIN data_alarms_dict d ON a.alarm_id = d.id
      WHERE a.eventtime_dt IS NOT NULL
      ORDER BY a.eventtime_dt DESC
      LIMIT 200
    `;

    const result = await queryDatabase("cc_landing", query);
    const processed_alarms = processAlarmData(result);

    return res.status(200).json({
      alarms: processed_alarms,
      total_count: processed_alarms.length,
      timestamp: new Date().toISOString()
    });

  } catch (error) {
    console.error('Failed to load alarms:', error);
    return res.status(200).json({
      alarms: [],
      total_count: 0,
      error: error instanceof Error ? error.message : 'Database connection failed'
    });
  }
};

// Get alarms for specific unit
export const handleGetUnitAlarms: RequestHandler = async (req, res) => {
  try {
    const unitId = parseInt(req.params.unitId);

    const query = `
      SELECT
        a.uuid,
        a.alarm_id,
        a.eventtype,
        a.eventtime,
        a.eventtime_dt,
        a.inserted_at,
        d.source,
        d.priority,
        d.displaypath,
        d.location,
        d.category,
        d.site_id
      FROM data_alarms a
      LEFT JOIN data_alarms_dict d ON a.alarm_id = d.id
      WHERE a.eventtime_dt IS NOT NULL
      AND d.source LIKE ?
      ORDER BY a.eventtime_dt DESC
      LIMIT 50
    `;

    const unit_pattern = `%MoorUnit${unitId}%`;
    const result = await queryDatabase("cc_landing", query, [unit_pattern]);
    const processed_alarms = processAlarmData(result, unitId);

    return res.status(200).json({
      unit_id: unitId,
      alarms: processed_alarms,
      total_count: processed_alarms.length,
      timestamp: new Date().toISOString()
    });

  } catch (error) {
    console.error('Failed to load unit alarms:', error);
    return res.status(200).json({
      unit_id: req.params.unitId,
      alarms: [],
      total_count: 0,
      error: error instanceof Error ? error.message : 'Database connection failed'
    });
  }
};

// Acknowledge alarm
export const handleAcknowledgeAlarm: RequestHandler = async (req, res) => {
  try {
    const alarmId = req.params.alarmId;
    const numeric_id = alarmId.replace('ALM', '').replace(/^0+/, '') || '0';

    const query = `
      UPDATE data_alarms 
      SET eventtype = 1
      WHERE alarm_id = ?
    `;

    await queryDatabase("cc_landing", query, [numeric_id]);

    res.json({
      message: `Alarm ${alarmId} acknowledged successfully`,
      timestamp: new Date().toISOString()
    });

  } catch (error) {
    console.error('Failed to acknowledge alarm:', error);
    res.json({
      error: error instanceof Error ? error.message : 'Failed to acknowledge alarm'
    });
  }
};

// Process alarm data from database results
function processAlarmData(results: any[], specificUnitId?: number): Alarm[] {
  return results.map(row => {
    // Extract unit info from source
    const source = row.source || '';
    let unit_name = 'Unknown';
    let alarm_description = 'System Alarm';

    if (source) {
      // Extract unit from source path
      const source_lower = source.toLowerCase();
      if (source_lower.includes('moorunit1') || source_lower.includes('moor_unit_1') || source_lower.includes('unit1') || source_lower.includes('unit_1')) {
        unit_name = 'MoorUnit1';
      } else if (source_lower.includes('moorunit2') || source_lower.includes('moor_unit_2') || source_lower.includes('unit2') || source_lower.includes('unit_2')) {
        unit_name = 'MoorUnit2';
      } else if (specificUnitId) {
        unit_name = `MoorUnit${specificUnitId}`;
      }

      // Extract alarm description from after '/alm:'
      if (source.includes('/alm:')) {
        alarm_description = source.split('/alm:').pop() || alarm_description;
      }
    }

    // Final fallback for unknown units
    if (unit_name === 'Unknown') {
      try {
        const alarm_id = parseInt(row.alarm_id || '0');
        unit_name = alarm_id % 2 === 1 ? 'MoorUnit1' : 'MoorUnit2';
      } catch {
        unit_name = 'MoorUnit1';
      }
    }

    // Priority mapping
    const priority_map: Record<string, number> = {
      '0': 0, '1': 1, '2': 2, '3': 3, '4': 4
    };
    const severity_level = priority_map[String(row.priority || 0)] || 1;

    // Event type mapping
    const eventtype_map: Record<string, string> = {
      '0': 'Active', '1': 'Acknowledged', '2': 'Cleared'
    };
    const alarm_status = eventtype_map[String(row.eventtype || 0)] || 'Active';

    // Calculate duration
    let duration = 'N/A';
    let corrected_event_time: Date | null = null;

    if (row.eventtime_dt) {
      try {
        let event_time = new Date(row.eventtime_dt);
        const current_time = new Date();

        // Adjust future timestamps to current year
        if (event_time > current_time) {
          event_time = new Date(event_time.getTime());
          event_time.setFullYear(current_time.getFullYear());
          if (event_time > current_time) {
            event_time.setFullYear(current_time.getFullYear() - 1);
          }
        }

        corrected_event_time = event_time;
        const duration_delta = current_time.getTime() - event_time.getTime();
        const total_seconds = duration_delta / 1000;

        if (total_seconds < 0) {
          duration = "Just now";
        } else if (total_seconds < 60) {
          duration = "< 1min";
        } else if (total_seconds < 3600) {
          const minutes = Math.floor(total_seconds / 60);
          duration = `${minutes}min`;
        } else if (total_seconds < 86400) {
          const hours = Math.floor(total_seconds / 3600);
          const minutes = Math.floor((total_seconds % 3600) / 60);
          duration = minutes > 0 ? `${hours}h ${minutes}min` : `${hours}h`;
        } else {
          const days = Math.floor(total_seconds / 86400);
          const hours = Math.floor((total_seconds % 86400) / 3600);
          duration = hours > 0 ? `${days}d ${hours}h` : `${days}d`;
        }
      } catch (error) {
        duration = 'N/A';
      }
    }

    return {
      id: `ALM${String(row.alarm_id || '000').padStart(3, '0')}`,
      unit: unit_name,
      type: alarm_description.split(' ')[0] || 'System',
      description: alarm_description,
      severity: severity_level as 0 | 1 | 2 | 3 | 4,
      timestamp: corrected_event_time ? corrected_event_time.toISOString().replace('T', ' ').replace(/\..+/, '') : String(row.eventtime_dt || 'Unknown'),
      duration,
      status: alarm_status as 'Active' | 'Acknowledged' | 'Cleared',
      uuid: row.uuid || '',
      location: String(row.location || ''),
      category: String(row.category || '')
    };
  });
}
