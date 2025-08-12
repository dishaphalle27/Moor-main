# Flask Backend for MoorTech Dashboard

This Flask backend connects to your MySQL databases and provides API endpoints for the React frontend.

## Setup Instructions

### 1. Install Python Dependencies

```bash
cd flask_backend
pip install -r requirements.txt
```

### 2. Configure Database Connection

Copy the example environment file and update with your MySQL credentials:

```bash
cp .env.example .env
```

Edit `.env` file:
```env
DB_HOST=localhost
DB_USER=your_mysql_username
DB_PASSWORD=your_mysql_password
DB_PORT=3306
```

### 3. Start the Flask Server

```bash
python run.py
```

The API will be available at `http://localhost:5000`

## API Endpoints

### Health Check
- `GET /api/health` - Check if the API is running
- `GET /api/test-db` - Test database connections to all 3 MySQL databases

### Alarms
- `GET /api/alarms` - Get all alarms from both cc_landing and ignitiondb
  - Query parameters: `severity`, `unit`, `status`, `search`
  - Combines data from `data_alarms` + `data_alarms_dict` (cc_landing) and `alarm_events` + `alarm_event_data` (ignitiondb)
- `POST /api/alarms/<alarm_id>/acknowledge` - Acknowledge an alarm

### Unit Monitoring
- `GET /api/units/<unit_id>/kpis` - Legacy KPI endpoint (fallback data)
- `GET /api/units/<unit_id>/status` - Get current unit status (mock data)

### Dashboard KPIs
- `GET /api/kpis/<unit_id>` - **Dashboard KPIs** from cc_dw
  - Uses `kpiresults`, `kpidim`, `kpiunitdim` tables
  - Returns: kpiid, kpiname, value, resultdate

### Tag Data & Telemetry
- `GET /api/tags/<tag_id>/history` - **Tag Trend Viewer** from ignitiondb
  - Uses `sqlt_data_1_2025_08`, `sqlth_te` tables
  - Returns: t_stamp, floatvalue, tagpath
- `GET /api/telemetry/<tag_id>` - **Telemetry Stats** from cc_dw
  - Uses `telemtagshistory`, `telemtagsdim` tables
  - Returns: timestamp, value, tagname

### Configuration
- `GET /api/configs` - **Config Dashboard** from both databases
  - cc_dw: `config table`
  - cc_landing: `landing_pull_config`

## Database Schema

The API connects to your exact MySQL table structure:

### cc_landing
- `data_alarms` - Alarm events with uuid, alarm_id, eventtype, eventtime
- `data_alarms_dict` - Alarm definitions with source, priority, displaypath
- `data_historical` & `data_historica_dictl` - Historical data
- `landing_pull_config` & `landing_pull_log` - Data pull configuration
- `salesforce_data_validation` - Validation data

### ignitiondb
- `alarm_events` & `alarm_event_data` - Ignition alarm system
- `sqlt_data_1_2025_07` & `sqlt_data_1_2025_08` - Time series historian data
- `sqlth_te` - Tag definitions (tagpath mapping)
- `sqlth_drv`, `sqlth_partitions`, `sqlth_sce`, `sqlth_scinfo` - Historian metadata
- `sqlth_annotations` - Tag annotations

### cc_dw (Data Warehouse)
- `asses` - Asset information and configuration
- `kpidim`, `kpiparams`, `kpiperioddim`, `kpiresults`, `kpiunitdim` - KPI system
- `telemtagsdim` & `telemtagshistory` - Telemetry data
- `config table` - System configuration

## Example API Calls

```bash
# Test database connections to all 3 databases
curl http://localhost:5000/api/test-db

# Get alarms from both databases
curl "http://localhost:5000/api/alarms?status=active"

# Get Dashboard KPIs for unit 1 (from cc_dw.kpiresults)
curl http://localhost:5000/api/kpis/1

# Get tag history for tag ID 5 (from ignitiondb)
curl http://localhost:5000/api/tags/5/history

# Get system configuration (from both databases)
curl http://localhost:5000/api/configs

# Get telemetry stats for tag ID 10 (from cc_dw)
curl http://localhost:5000/api/telemetry/10

# Legacy endpoints (fallback/mock data)
curl http://localhost:5000/api/units/1/status
curl "http://localhost:5000/api/units/1/kpis?period=7D"

# Acknowledge an alarm
curl -X POST http://localhost:5000/api/alarms/ALM001/acknowledge
```

## CORS Configuration

CORS is enabled for all origins to allow the React frontend to connect. In production, configure specific origins in `app.py`.
