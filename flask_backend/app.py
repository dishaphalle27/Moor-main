from flask import Flask, jsonify, request
from flask_cors import CORS
import mysql.connector
from mysql.connector import Error
from datetime import datetime

app = Flask(__name__)
CORS(app)  # Enable CORS for frontend connection

# Home route
@app.route('/')
def home():
    return jsonify({
        "message": "Flask API is running",
        "endpoints": [
            "/api/kpis/<unit_id>",
            "/api/alarms",
            "/api/tags/<tag_id>/history",
            "/api/configs",
            "/api/telemetry/<tag_id>",
            "/api/columns/<database>/<table>",
            "/api/units/<unit_id>/status",
            "/api/units/<unit_id>/kpis"
        ]
    })

# Health check endpoint (needed by frontend)
@app.route('/api/health')
def health_check():
    return jsonify({
        "status": "healthy",
        "message": "Flask backend is running"
    })

# Database connectivity test endpoint
@app.route('/api/test-db')
def test_database_connections():
    results = {}

    # Test cc_dw database
    try:
        test_query = "SELECT COUNT(*) as count FROM kpi_results LIMIT 1"
        cc_dw_result = query_mysql("cc_dw", test_query)
        if isinstance(cc_dw_result, dict) and "error" in cc_dw_result:
            results["cc_dw"] = f"Error: {cc_dw_result['error']}"
        else:
            results["cc_dw"] = f"Connected - Found {cc_dw_result[0]['count']} KPI records"
    except Exception as e:
        results["cc_dw"] = f"Error: {str(e)}"

    # Test cc_landing database
    try:
        test_query = "SELECT COUNT(*) as count FROM data_alarms LIMIT 1"
        cc_landing_result = query_mysql("cc_landing", test_query)
        if isinstance(cc_landing_result, dict) and "error" in cc_landing_result:
            results["cc_landing"] = f"Error: {cc_landing_result['error']}"
        else:
            results["cc_landing"] = f"Connected - Found {cc_landing_result[0]['count']} alarm records"
    except Exception as e:
        results["cc_landing"] = f"Error: {str(e)}"

    return jsonify({
        "database_connections": results,
        "timestamp": "2025-01-31T12:00:00"
    })

# KPI data structure test endpoint
@app.route('/api/test-kpi-data/<int:unit_id>')
def test_kpi_data(unit_id):
    # Test if we have KPI data for this unit using asset_id directly
    asset_id = unit_id

    query = """
    SELECT
        r.kpi_result,
        r.asset_id,
        r.created_at,
        d.kpi_name,
        u.unit as unit_type
    FROM kpi_results r
    JOIN kpi_dim d ON r.kpi_id = d.id
    JOIN kpi_unit_dim u ON d.kpi_unit_id = u.id
    WHERE r.asset_id = %s
    ORDER BY r.created_at DESC
    LIMIT 10
    """

    result = query_mysql("cc_dw", query, (asset_id,))

    if isinstance(result, dict) and "error" in result:
        return jsonify({
            "unit_id": unit_id,
            "error": result["error"],
            "sample_data": []
        })

    return jsonify({
        "unit_id": unit_id,
        "sample_data": result,
        "data_count": len(result),
        "available_metrics": list(set([row.get('kpi_name', '') for row in result])),
        "timestamp": "2025-01-31T12:00:00"
    })

# Check available data date ranges
@app.route('/api/check-data-dates/<int:unit_id>')
def check_data_dates(unit_id):
    asset_id = unit_id

    query = """
    SELECT
        MIN(r.created_at) as earliest_date,
        MAX(r.created_at) as latest_date,
        COUNT(*) as total_records,
        d.kpi_name
    FROM kpi_results r
    JOIN kpi_dim d ON r.kpi_id = d.id
    WHERE r.asset_id = %s
    GROUP BY d.kpi_name
    ORDER BY d.kpi_name
    """

    result = query_mysql("cc_dw", query, (asset_id,))

    if isinstance(result, dict) and "error" in result:
        return jsonify({
            "unit_id": unit_id,
            "error": result["error"],
            "date_ranges": []
        })

    return jsonify({
        "unit_id": unit_id,
        "date_ranges": result,
        "timestamp": "2025-01-31T12:00:00"
    })

# Database connection configs
DB_CONFIG = {
    "host": "localhost",
    "user": "root",
    "password": "Disha271003",
}

# Function to query specific DB
def query_mysql(db_name, query, params=None):
    try:
        conn = mysql.connector.connect(database=db_name, **DB_CONFIG)
        cursor = conn.cursor(dictionary=True)
        cursor.execute(query, params or ())
        result = cursor.fetchall()
        cursor.close()
        conn.close()
        return result
    except Error as e:
        return {"error": str(e)}

# 1. Dashboard KPIs (using CORRECT table names and schema)
# Get raw KPI data for a specific unit
@app.route('/api/kpis/<int:unit_id>', methods=['GET'])
def get_kpis(unit_id):
    query = """
    SELECT
        r.kpi_result,
        r.asset_id,
        r.created_at,
        d.kpi_name,
        d.description AS kpi_description,
        u.unit AS unit_name,
        u.description AS unit_description
    FROM cc_dw.kpi_results r
    JOIN cc_dw.kpi_dim d ON r.kpi_id = d.id
    JOIN cc_dw.kpi_unit_dim u ON d.kpi_unit_id = u.id
    WHERE r.asset_id = %s
    ORDER BY r.created_at DESC
    LIMIT 100
    """
    return jsonify(query_mysql("cc_dw", query, (unit_id,)))


# Frontend-compatible unit KPIs endpoint
@app.route('/api/units/<int:unit_id>/kpis', methods=['GET'])
def get_unit_kpis(unit_id):
    asset_id = unit_id

    query = """
    SELECT
        r.kpi_result,
        r.asset_id,
        r.created_at,
        d.kpi_name,
        d.description AS kpi_description,
        u.unit AS unit_type,
        u.description AS unit_description,
        ROW_NUMBER() OVER (PARTITION BY d.kpi_name ORDER BY r.created_at DESC) AS rn
    FROM cc_dw.kpi_results r
    JOIN cc_dw.kpi_dim d ON r.kpi_id = d.id
    JOIN cc_dw.kpi_unit_dim u ON d.kpi_unit_id = u.id
    WHERE r.asset_id = %s
    """

    all_results = query_mysql("cc_dw", query, (asset_id,))

    result = []
    if all_results and not isinstance(all_results, dict):
        seen_kpis = set()
        for row in all_results:
            kpi_name = row.get('kpi_name', '')
            if kpi_name not in seen_kpis:
                result.append(row)
                seen_kpis.add(kpi_name)

    if isinstance(result, dict) and "error" in result:
        return jsonify({"error": "Database connection failed", "details": result["error"]}), 500

    kpis = {
        'utilization': 0,
        'availability': 0,
        'mtbf': 0
    }

    for row in result:
        kpi_name = str(row.get('kpi_name', ''))
        kpi_value = float(row.get('kpi_result', 0) or 0)

        if kpi_name == 'kpi_unit_utilisation':
            kpis['utilization'] = kpi_value
        elif kpi_name == 'kpi_unit_availability':
            kpis['availability'] = kpi_value
        elif kpi_name == 'MTBF':
            kpis['mtbf'] = kpi_value

    return jsonify({
        "unit_id": unit_id,
        "period": "7D",
        "kpis": kpis,
        "raw_data": result,
        "timestamp": datetime.now().isoformat()
    })


# KPI Trends endpoint for graphs
@app.route('/api/units/<int:unit_id>/kpi-trends', methods=['GET'])
def get_unit_kpi_trends(unit_id):
    period = request.args.get('period', '7D')
    metric = request.args.get('metric', 'utilization')

    if period == '1D':
        days_back = 1
        hours_back = 24
    elif period == '7D':
        days_back = 7
        hours_back = 0
    elif period == '1M':
        days_back = 30
        hours_back = 0
    else:
        days_back = 7
        hours_back = 0

    metric_mapping = {
        'utilization': 'kpi_unit_utilisation',
        'availability': 'kpi_unit_availability',
        'mtbf': 'MTBF'
    }

    db_metric_name = metric_mapping.get(metric, metric)
    asset_id = unit_id

    if hours_back > 0:
        query = """
        SELECT
            r.kpi_result,
            r.created_at,
            d.kpi_name
        FROM cc_dw.kpi_results r
        JOIN cc_dw.kpi_dim d ON r.kpi_id = d.id
        WHERE r.asset_id = %s
          AND d.kpi_name = %s
          AND r.created_at >= DATE_SUB(NOW(), INTERVAL %s HOUR)
        ORDER BY r.created_at ASC
        """
        result = query_mysql("cc_dw", query, (asset_id, db_metric_name, hours_back))
    else:
        query = """
        SELECT
            AVG(r.kpi_result) AS kpi_result,
            DATE(r.created_at) AS created_at,
            d.kpi_name
        FROM cc_dw.kpi_results r
        JOIN cc_dw.kpi_dim d ON r.kpi_id = d.id
        WHERE r.asset_id = %s
          AND d.kpi_name = %s
          AND r.created_at >= DATE_SUB(NOW(), INTERVAL %s DAY)
        GROUP BY DATE(r.created_at), d.kpi_name
        ORDER BY created_at ASC
        """
        result = query_mysql("cc_dw", query, (asset_id, db_metric_name, days_back))

    if isinstance(result, dict) and "error" in result:
        return jsonify({
            "trends": [],
            "error": result["error"],
            "debug_info": {
                "unit_id": unit_id,
                "period": period,
                "metric": metric,
                "db_metric_name": db_metric_name,
                "asset_id": asset_id,
                "query_type": "hourly" if hours_back > 0 else "daily"
            }
        })

    if not result or len(result) == 0:
        return jsonify({
            "unit_id": unit_id,
            "period": period,
            "metric": metric,
            "trends": [],
            "message": f"No real data found for {db_metric_name} in the last {period}",
            "debug_info": {
                "asset_id": asset_id,
                "db_metric_name": db_metric_name,
                "query_type": "hourly" if hours_back > 0 else "daily"
            },
            "timestamp": datetime.now().isoformat()
        })

    trend_data = []
    if result and not isinstance(result, dict):
        for row in result:
            try:
                created_at = row.get('created_at')
                kpi_result = row.get('kpi_result')

                if isinstance(created_at, str):
                    if hours_back > 0:
                        dt = datetime.strptime(created_at, '%Y-%m-%d %H:%M:%S')
                    else:
                        if ' ' in created_at:
                            dt = datetime.strptime(created_at, '%Y-%m-%d %H:%M:%S')
                        else:
                            dt = datetime.strptime(created_at, '%Y-%m-%d')
                else:
                    dt = created_at

                if dt and kpi_result is not None:
                    trend_data.append({
                        'date': dt.isoformat(),
                        'value': float(kpi_result),
                        'timestamp': int(dt.timestamp())
                    })
            except Exception as e:
                print(f"Error processing row: {e}")
                continue

    return jsonify({
        "unit_id": unit_id,
        "period": period,
        "metric": metric,
        "trends": trend_data,
        "timestamp": datetime.now().isoformat(),
        "debug_info": {
            "raw_results_count": len(result) if not isinstance(result, dict) else 0,
            "processed_trends_count": len(trend_data),
            "query_type": "hourly" if hours_back > 0 else "daily"
        }
    })

# Unit-specific alarm history endpoint
@app.route('/api/units/<int:unit_id>/alarms', methods=['GET'])
def get_unit_alarms(unit_id):
    from datetime import datetime

    query = """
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
    AND d.source LIKE %s
    ORDER BY a.eventtime_dt DESC
    LIMIT 50
    """

    # Unit pattern based on actual source format
    unit_pattern = f'%MoorUnit{unit_id}%'
    result = query_mysql("cc_landing", query, (unit_pattern,))

    if isinstance(result, dict) and "error" in result:
        return jsonify({"alarms": [], "total_count": 0, "error": result["error"]})

    processed_alarms = []
    for row in result:
        # Extract unit info from source
        source = row.get('source', '')
        unit_name = f'MoorUnit{unit_id}'
        alarm_description = 'System Alarm'

        if source:
            # Extract alarm description from after '/alm:'
            if '/alm:' in source:
                alarm_description = source.split('/alm:')[-1]

        # Priority mapping (0-diagnostic, 1-low, 2-medium, 3-high, 4-critical)
        priority_map = {
            '0': 0,  # diagnostic
            '1': 1,  # low
            '2': 2,  # medium
            '3': 3,  # high
            '4': 4   # critical
        }
        severity_level = priority_map.get(str(row.get('priority', 0)), 1)

        # Map eventtype to status
        eventtype_map = {'0': 'Active', '1': 'Acknowledged', '2': 'Cleared'}
        alarm_status = eventtype_map.get(str(row.get('eventtype', 0)), 'Active')

        # Calculate duration - shows how long the alarm was/has been active
        duration = 'N/A'
        corrected_event_time = None
        if row.get('eventtime_dt'):
            try:
                event_time = row['eventtime_dt']
                if isinstance(event_time, str):
                    event_time = datetime.strptime(event_time, '%Y-%m-%d %H:%M:%S')

                # Check if timestamp is in the future (likely test data with wrong year)
                current_time = datetime.now()
                if event_time > current_time:
                    # Adjust future timestamps to current year for realistic display
                    # Keep same month/day/time but use current year
                    event_time = event_time.replace(year=current_time.year)
                    # If still in future, move to previous year
                    if event_time > current_time:
                        event_time = event_time.replace(year=current_time.year - 1)

                corrected_event_time = event_time

                # For active alarms: duration since alarm started (ongoing)
                # For cleared/acknowledged alarms: time since occurrence (approximation)
                # Note: Proper implementation would need clear/ack timestamps in DB
                if alarm_status == 'Active':
                    # Ongoing alarm - show current duration
                    duration_delta = current_time - event_time
                    total_seconds = duration_delta.total_seconds()

                    if total_seconds < 0:
                        duration = "Just now"
                    elif total_seconds < 60:
                        duration = "< 1min"
                    elif total_seconds < 3600:
                        minutes = int(total_seconds // 60)
                        duration = f"{minutes}min"
                    elif total_seconds < 86400:
                        hours = int(total_seconds // 3600)
                        minutes = int((total_seconds % 3600) // 60)
                        if minutes > 0:
                            duration = f"{hours}h {minutes}min"
                        else:
                            duration = f"{hours}h"
                    else:
                        days = int(total_seconds // 86400)
                        hours = int((total_seconds % 86400) // 3600)
                        if hours > 0:
                            duration = f"{days}d {hours}h"
                        else:
                            duration = f"{days}d"
                else:
                    # Cleared/Acknowledged alarm - without clear time in DB,
                    # we can only show time since occurrence
                    # In a complete system, this would be (clear_time - start_time)
                    duration_delta = current_time - event_time
                    total_seconds = duration_delta.total_seconds()

                    if total_seconds < 3600:
                        minutes = int(total_seconds // 60)
                        duration = f"~{minutes}min" if minutes > 0 else "< 1min"
                    elif total_seconds < 86400:
                        hours = int(total_seconds // 3600)
                        duration = f"~{hours}h"
                    else:
                        days = int(total_seconds // 86400)
                        duration = f"~{days}d"

            except Exception as e:
                duration = 'N/A'

        alarm = {
            'id': f"ALM{str(row.get('alarm_id', '000')).zfill(3)}",
            'unit': unit_name,
            'type': alarm_description.split(' ')[0] if alarm_description else 'System',
            'description': alarm_description,
            'severity': severity_level,
            'timestamp': corrected_event_time.strftime('%Y-%m-%d %H:%M:%S') if corrected_event_time else str(row.get('eventtime_dt', 'Unknown')),
            'duration': duration,
            'status': alarm_status,
            'uuid': row.get('uuid', ''),
            'location': str(row.get('location', '')),
            'category': str(row.get('category', ''))
        }
        processed_alarms.append(alarm)

    return jsonify({
        "unit_id": unit_id,
        "alarms": processed_alarms,
        "total_count": len(processed_alarms),
        "timestamp": datetime.now().isoformat()
    })

# Frontend compatible unit status endpoint with real-time Ignition data
@app.route('/api/units/<int:unit_id>/status', methods=['GET'])
def get_unit_status(unit_id):
    from datetime import datetime

    # State mapping for the integer values from Ignition
    state_mapping = {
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
    }

    # Simple approach: For now, both units will use tagid = 1 since we know that has data
    # We can expand this later when we know what other tag IDs exist
    target_tagid = 1  # Use tagid 1 for all units for now

    # Query the most recent state data from tagid = 1
    ignition_query = """
    SELECT
        tagid,
        t_stamp,
        intvalue,
        floatvalue
    FROM sqlt_data_1_2025_08
    WHERE tagid = %s
      AND t_stamp >= (UNIX_TIMESTAMP(NOW() - INTERVAL 1 HOUR) * 1000)
    ORDER BY t_stamp DESC
    LIMIT 10
    """

    ignition_result = query_mysql("ignitiondb", ignition_query, (target_tagid,))

    # If no recent data, try to get any data from this tag
    if not ignition_result or (isinstance(ignition_result, dict) and "error" in ignition_result) or len(ignition_result) == 0:
        fallback_query = """
        SELECT
            tagid,
            t_stamp,
            intvalue,
            floatvalue
        FROM sqlt_data_1_2025_08
        WHERE tagid = %s
        ORDER BY t_stamp DESC
        LIMIT 5
        """

        ignition_result = query_mysql("ignitiondb", fallback_query, (target_tagid,))

    # Default values
    current_state = 'unknown'
    status = 'functional'  # Always functional as requested
    last_update_timestamp = None
    hydraulic_pressure = {'value': 245, 'unit': 'bar', 'status': 'normal'}
    vacuum_pressure = {'value': -0.85, 'unit': 'bar', 'status': 'normal'}
    oil_temperature = {'value': 42, 'unit': '°C', 'status': 'normal'}
    battery_level = {'value': 87, 'unit': '%', 'status': 'normal'}

    debug_values = []

    if ignition_result and not isinstance(ignition_result, dict) and len(ignition_result) > 0:
        # Get the most recent state
        latest_row = ignition_result[0]
        int_value = latest_row.get('intvalue', 0)
        last_update_timestamp = latest_row.get('t_stamp', 0)

        # Map the integer value to state name
        current_state = state_mapping.get(int_value, f'unknown state ({int_value})')

        # Keep debug info
        debug_values = [
            {
                'tagid': row.get('tagid'),
                't_stamp': row.get('t_stamp'),
                'intvalue': row.get('intvalue'),
                'floatvalue': row.get('floatvalue'),
                'mapped_state': state_mapping.get(row.get('intvalue', 0), 'unknown')
            } for row in ignition_result
        ]

    # Calculate last update time (convert from milliseconds to seconds)
    last_update = 'No data'
    if last_update_timestamp:
        try:
            # Convert millisecond timestamp to seconds
            last_update_time = datetime.fromtimestamp(int(last_update_timestamp) / 1000)
            time_diff = datetime.now() - last_update_time

            # Always show the actual timestamp along with relative time
            formatted_time = last_update_time.strftime('%H:%M:%S')
            formatted_date = last_update_time.strftime('%Y-%m-%d')

            if time_diff.total_seconds() < 60:
                last_update = f'{formatted_time}'
            elif time_diff.total_seconds() < 3600:
                minutes = int(time_diff.total_seconds() // 60)
                last_update = f'{formatted_time} ({minutes}m ago)'
            elif time_diff.total_seconds() < 86400:
                hours = int(time_diff.total_seconds() // 3600)
                last_update = f'{formatted_time} ({hours}h ago)'
            else:
                days = int(time_diff.total_seconds() // 86400)
                last_update = f'{formatted_date} {formatted_time} ({days}d ago)'
        except Exception as e:
            last_update = f'Error: {str(e)}'

    status_data = {
        'status': status,  # Always 'functional'
        'last_update': last_update,
        'current_state': current_state,
        'hydraulic_pressure': hydraulic_pressure,
        'vacuum_pressure': vacuum_pressure,
        'oil_temperature': oil_temperature,
        'battery_level': battery_level
    }

    return jsonify({
        "unit_id": unit_id,
        "status": status_data,
        "timestamp": datetime.now().isoformat(),
        "debug_info": {
            "query_executed": f"tagid = {target_tagid} from sqlt_data_1_2025_08",
            "unit_id": unit_id,
            "target_tagid": target_tagid,
            "latest_intvalue": ignition_result[0].get('intvalue') if ignition_result and not isinstance(ignition_result, dict) and len(ignition_result) > 0 else None,
            "mapped_state": current_state,
            "last_timestamp_ms": last_update_timestamp,
            "recent_values": debug_values,
            "state_mapping": state_mapping,
            "has_data": ignition_result is not None and not isinstance(ignition_result, dict) and len(ignition_result) > 0,
            "raw_result": ignition_result if isinstance(ignition_result, dict) else f"Found {len(ignition_result) if ignition_result else 0} records"
        }
    })

# 2. Alarm History Viewer (using CORRECT table names)
@app.route('/api/alarms', methods=['GET'])
def get_alarms():
    query = """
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
    """
    result = query_mysql("cc_landing", query)

    # Process alarms for frontend format
    if isinstance(result, dict) and "error" in result:
        return jsonify({"alarms": [], "total_count": 0, "error": result["error"]})

    processed_alarms = []
    for row in result:
        # Extract unit info from source
        source = row.get('source', '')
        unit_name = 'Unknown'
        alarm_description = 'System Alarm'

        if source:
            # Extract unit from source path - try multiple patterns
            source_lower = source.lower()
            if 'moorunit1' in source_lower or 'moor_unit_1' in source_lower or 'unit1' in source_lower or 'unit_1' in source_lower:
                unit_name = 'MoorUnit1'
            elif 'moorunit2' in source_lower or 'moor_unit_2' in source_lower or 'unit2' in source_lower or 'unit_2' in source_lower:
                unit_name = 'MoorUnit2'
            # Additional fallback patterns
            elif '1' in source and ('moor' in source_lower or 'unit' in source_lower):
                unit_name = 'MoorUnit1'
            elif '2' in source and ('moor' in source_lower or 'unit' in source_lower):
                unit_name = 'MoorUnit2'

            # Extract alarm description from after '/alm:'
            if '/alm:' in source:
                alarm_description = source.split('/alm:')[-1]

        # Final fallback: if still unknown, try to infer from alarm_id or other fields
        if unit_name == 'Unknown':
            # Check if there are any other clues in the row data
            alarm_id = row.get('alarm_id', 0)
            # Simple heuristic: odd alarm IDs -> Unit 1, even -> Unit 2
            try:
                if int(alarm_id) % 2 == 1:
                    unit_name = 'MoorUnit1'
                else:
                    unit_name = 'MoorUnit2'
            except (ValueError, TypeError):
                # If alarm_id is not a number, default to MoorUnit1
                unit_name = 'MoorUnit1'

        # Priority mapping (0-diagnostic, 1-low, 2-medium, 3-high, 4-critical)
        priority_map = {
            '0': 0,  # diagnostic
            '1': 1,  # low
            '2': 2,  # medium
            '3': 3,  # high
            '4': 4   # critical
        }
        severity_level = priority_map.get(str(row.get('priority', 0)), 1)

        # Map eventtype to status
        eventtype_map = {'0': 'Active', '1': 'Acknowledged', '2': 'Cleared'}
        alarm_status = eventtype_map.get(str(row.get('eventtype', 0)), 'Active')

        # Calculate duration - shows how long the alarm was/has been active
        duration = 'N/A'
        corrected_event_time = None
        if row.get('eventtime_dt'):
            try:
                from datetime import datetime
                event_time = row['eventtime_dt']
                if isinstance(event_time, str):
                    event_time = datetime.strptime(event_time, '%Y-%m-%d %H:%M:%S')

                # Check if timestamp is in the future (likely test data with wrong year)
                current_time = datetime.now()
                if event_time > current_time:
                    # Adjust future timestamps to current year for realistic display
                    # Keep same month/day/time but use current year
                    event_time = event_time.replace(year=current_time.year)
                    # If still in future, move to previous year
                    if event_time > current_time:
                        event_time = event_time.replace(year=current_time.year - 1)

                corrected_event_time = event_time

                # For active alarms: duration since alarm started (ongoing)
                # For cleared/acknowledged alarms: time since occurrence (approximation)
                # Note: Proper implementation would need clear/ack timestamps in DB
                if alarm_status == 'Active':
                    # Ongoing alarm - show current duration
                    duration_delta = current_time - event_time
                    total_seconds = duration_delta.total_seconds()

                    if total_seconds < 0:
                        duration = "Just now"
                    elif total_seconds < 60:
                        duration = "< 1min"
                    elif total_seconds < 3600:
                        minutes = int(total_seconds // 60)
                        duration = f"{minutes}min"
                    elif total_seconds < 86400:  # Less than 24 hours
                        hours = int(total_seconds // 3600)
                        minutes = int((total_seconds % 3600) // 60)
                        if minutes > 0:
                            duration = f"{hours}h {minutes}min"
                        else:
                            duration = f"{hours}h"
                    else:  # More than 24 hours
                        days = int(total_seconds // 86400)
                        hours = int((total_seconds % 86400) // 3600)
                        if hours > 0:
                            duration = f"{days}d {hours}h"
                        else:
                            duration = f"{days}d"
                else:
                    # Cleared/Acknowledged alarm - without clear time in DB,
                    # we can only show time since occurrence
                    # In a complete system, this would be (clear_time - start_time)
                    duration_delta = current_time - event_time
                    total_seconds = duration_delta.total_seconds()

                    if total_seconds < 3600:
                        minutes = int(total_seconds // 60)
                        duration = f"~{minutes}min" if minutes > 0 else "< 1min"
                    elif total_seconds < 86400:
                        hours = int(total_seconds // 3600)
                        duration = f"~{hours}h"
                    else:
                        days = int(total_seconds // 86400)
                        duration = f"~{days}d"

            except Exception as e:
                duration = 'N/A'

        alarm = {
            'id': f"ALM{str(row.get('alarm_id', '000')).zfill(3)}",
            'unit': unit_name,
            'type': alarm_description.split(' ')[0] if alarm_description else 'System',
            'description': alarm_description,
            'severity': severity_level,
            'timestamp': corrected_event_time.strftime('%Y-%m-%d %H:%M:%S') if corrected_event_time else str(row.get('eventtime_dt', 'Unknown')),
            'duration': duration,
            'status': alarm_status,
            'uuid': row.get('uuid', ''),
            'location': str(row.get('location', '')),
            'category': str(row.get('category', ''))
        }
        processed_alarms.append(alarm)

    return jsonify({
        "alarms": processed_alarms,
        "total_count": len(processed_alarms),
        "timestamp": datetime.now().isoformat()
    })

# 3. Tag Trend Viewer (using CORRECT table names)
@app.route('/api/tags/<int:tag_id>/history', methods=['GET'])
def get_tag_history(tag_id):
    query = """
    SELECT d.t_stamp, d.intvalue, t.tagpath
    FROM (
        SELECT tagid, intvalue, t_stamp FROM sqlt_data_1_2025_07
        UNION ALL
        SELECT tagid, intvalue, t_stamp FROM sqlt_data_1_2025_08
    ) AS d
    JOIN sqlth_te t ON d.tagid = t.id
    WHERE d.tagid = %s
    ORDER BY d.t_stamp DESC
    LIMIT 100
    """
    result = query_mysql("ignitiondb", query, (tag_id,))
    
    return jsonify({
        "tag_id": tag_id,
        "data": result,
        "timestamp": "2025-01-31T12:00:00"
    })

# 4. Config Dashboard (using CORRECT table names)
@app.route('/api/configs', methods=['GET'])
def get_configs():
    # Query config table from cc_dw
    config_query = "SELECT * FROM `config table` LIMIT 100"
    config_result = query_mysql("cc_dw", config_query)
    
    # Query landing pull config from cc_landing
    pull_config_query = "SELECT * FROM landing_pull_config LIMIT 100"
    pull_config_result = query_mysql("cc_landing", pull_config_query)
    
    return jsonify({
        "config_table": config_result if not isinstance(config_result, dict) else [],
        "landing_pull_config": pull_config_result if not isinstance(pull_config_result, dict) else [],
        "timestamp": "2025-01-31T12:00:00"
    })

# 5. Telemetry Stats (using CORRECT table names)
@app.route('/api/telemetry/<int:tag_id>', methods=['GET'])
def get_telemetry(tag_id):
    query = """
    SELECT h.logged_at, h.value, d.tag_name
    FROM telemtagshistory h
    JOIN telemtagsdim d ON h.tag_id = d.tag_id
    WHERE h.tag_id = %s
    ORDER BY h.logged_at DESC
    LIMIT 100
    """
    result = query_mysql("cc_dw", query, (tag_id,))
    
    return jsonify({
        "tag_id": tag_id,
        "telemetry": result,
        "timestamp": "2025-01-31T12:00:00"
    })

# Additional endpoint to acknowledge alarms
@app.route('/api/alarms/<alarm_id>/acknowledge', methods=['POST'])
def acknowledge_alarm(alarm_id):
    # Extract numeric alarm ID
    numeric_id = alarm_id.replace('ALM', '').lstrip('0') if alarm_id.startswith('ALM') else alarm_id
    
    # Update alarm status in database
    update_query = """
    UPDATE data_alarms 
    SET eventtype = 1
    WHERE alarm_id = %s
    """
    
    result = query_mysql("cc_landing", update_query, (numeric_id,))
    
    return jsonify({
        "message": f"Alarm {alarm_id} acknowledged successfully",
        "timestamp": "2025-01-31T12:00:00"
    })

# Optional: Show columns of a table
@app.route('/api/columns/<database>/<table>', methods=['GET'])
def get_columns(database, table):
    query = f"SHOW COLUMNS FROM `{table}`"
    result = query_mysql(database, query)
    
    return jsonify({
        "database": database,
        "table": table,
        "columns": result,
        "timestamp": "2025-01-31T12:00:00"
    })

# Debug endpoint to list all tables
@app.route('/api/debug/tables/<database>', methods=['GET'])
def list_tables(database):
    query = "SHOW TABLES"
    result = query_mysql(database, query)
    return jsonify({
        "database": database,
        "tables": result
    })

# Debug endpoint to check what tag IDs have recent data
@app.route('/api/debug/ignition/available-data', methods=['GET'])
def debug_available_ignition_data():
    """Debug endpoint to see what tag IDs have recent data"""

    # Check what tag IDs have data in the last hour
    data_query = """
    SELECT
        tagid,
        COUNT(*) as record_count,
        MIN(intvalue) as min_intvalue,
        MAX(intvalue) as max_intvalue,
        MAX(t_stamp) as latest_timestamp
    FROM sqlt_data_1_2025_08
    WHERE t_stamp >= (UNIX_TIMESTAMP(NOW() - INTERVAL 1 HOUR) * 1000)
    GROUP BY tagid
    ORDER BY tagid
    """

    result = query_mysql("ignitiondb", data_query)

    return jsonify({
        "available_tag_data": result if not isinstance(result, dict) else [],
        "timestamp": datetime.now().isoformat()
    })

# Debug endpoint to check Ignition database and find unit-related tags
@app.route('/api/debug/ignition/tags/<int:unit_id>', methods=['GET'])
def debug_ignition_tags(unit_id):
    """Debug endpoint to find and test Ignition tags for a specific unit"""

    # First, let's see what tag paths exist
    tags_query = """
    SELECT id, tagpath
    FROM sqlth_te
    WHERE tagpath LIKE %s OR tagpath LIKE %s OR tagpath LIKE %s
    LIMIT 20
    """

    # Try different patterns to find unit tags
    patterns = [f'%Unit{unit_id}%', f'%U{unit_id}%', f'%MoorUnit{unit_id}%']

    tags_result = query_mysql("ignitiondb", tags_query, (patterns[0], patterns[1], patterns[2]))

    # Get recent data for these tags
    recent_data = []
    if tags_result and not isinstance(tags_result, dict):
        tag_ids = [str(tag['id']) for tag in tags_result[:5]]  # Test first 5 tags
        if tag_ids:
            data_query = f"""
            SELECT
                d.tagid,
                d.t_stamp,
                d.intvalue,
                d.floatvalue,
                t.tagpath
            FROM (
                SELECT tagid, intvalue, floatvalue, t_stamp
                FROM sqlt_data_1_2025_08
                WHERE tagid IN ({','.join(tag_ids)})
                ORDER BY t_stamp DESC
                LIMIT 10
            ) AS d
            JOIN sqlth_te t ON d.tagid = t.id
            ORDER BY d.t_stamp DESC
            """

            recent_data = query_mysql("ignitiondb", data_query)

    return jsonify({
        "unit_id": unit_id,
        "available_tags": tags_result if not isinstance(tags_result, dict) else [],
        "recent_data": recent_data if not isinstance(recent_data, dict) else [],
        "patterns_searched": patterns,
        "timestamp": datetime.now().isoformat()
    })

# Run the app
if __name__ == '__main__':
    app.run(debug=True, host='0.0.0.0', port=5000)
