// API base URL - requires Flask backend to be running locally
const API_BASE_URL = 'http://localhost:5000/api';

// API response types
export interface ApiResponse<T> {
  data?: T;
  error?: string;
  timestamp?: string;
  
}

export interface Alarm {
  id: string;
  unit: string;
  type: string;
  description: string;
  severity: 0 | 1 | 2 | 3 | 4; // 0-diagnostic, 1-low, 2-medium, 3-high, 4-critical
  timestamp: string;
  duration: string;
  status: 'Active' | 'Acknowledged' | 'Cleared';
  uuid?: string;
  location?: string;
  category?: string;
  acknowledgedBy?: string;
}

export interface UnitKPIs {
  utilization: number;
  availability: number;
  mtbf: number;
  efficiency: number;
  power_consumption: number;
  cycle_time: number;
}

export interface UnitStatus {
  status: 'operational' | 'maintenance' | 'alarm' | 'offline';
  last_update: string;
  active_alarms: number;
  current_state: string;
  hydraulic_pressure: { value: number; unit: string; status: string };
  vacuum_pressure: { value: number; unit: string; status: string };
  oil_temperature: { value: number; unit: string; status: string };
  battery_level: { value: number; unit: string; status: string };
}

class ApiService {
  private isCloudEnvironment(): boolean {
    return typeof window !== 'undefined' &&
           (window.location.hostname.includes('fly.dev') ||
            window.location.hostname.includes('vercel.app') ||
            window.location.hostname.includes('netlify.app') ||
            window.location.hostname !== 'localhost');
  }

  private async fetchWithErrorHandling<T>(url: string, options?: RequestInit): Promise<T> {
    try {
      const response = await fetch(`${API_BASE_URL}${url}`, {
        headers: {
          'Content-Type': 'application/json',
          ...options?.headers,
        },
        ...options,
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      const data = await response.json();
      return data;
    } catch (error) {
      if (error instanceof TypeError && error.message.includes('Failed to fetch')) {
        if (this.isCloudEnvironment()) {
          throw new Error('Cannot connect to Flask backend from cloud environment. Please run the dashboard locally to connect to your MySQL databases.');
        } else {
          throw new Error('Flask backend is not running. Please start the Flask server at http://localhost:5000');
        }
      }
      console.error(`API Error for ${url}:`, error);
      throw error;
    }
  }

  // Health check
  async healthCheck(): Promise<{ status: string; timestamp: string; message: string }> {
    return this.fetchWithErrorHandling('/health');
  }

  // Test database connections
  async testDatabaseConnections(): Promise<{ database_connections: Record<string, string>; timestamp: string }> {
    return this.fetchWithErrorHandling('/test-db');
  }

  // Alarm APIs
  async getAlarms(filters?: {
    severity?: string;
    unit?: string;
    status?: string;
    search?: string;
  }): Promise<{ alarms: Alarm[]; total_count: number; timestamp: string }> {
    const params = new URLSearchParams();
    if (filters?.severity && filters.severity !== 'all') params.append('severity', filters.severity);
    if (filters?.unit && filters.unit !== 'all') params.append('unit', filters.unit);
    if (filters?.status && filters.status !== 'all') params.append('status', filters.status);
    if (filters?.search) params.append('search', filters.search);

    const url = `/alarms${params.toString() ? `?${params.toString()}` : ''}`;
    return this.fetchWithErrorHandling(url);
  }

  async acknowledgeAlarm(alarmId: string): Promise<{ message: string; timestamp: string }> {
    return this.fetchWithErrorHandling(`/alarms/${alarmId}/acknowledge`, {
      method: 'POST',
    });
  }

  // Unit APIs
  async getUnitKPIs(unitId: string, period: string = '7D'): Promise<{
    unit_id: string;
    period: string;
    kpis: UnitKPIs;
    raw_data: any[];
    timestamp: string;
  }> {
    return this.fetchWithErrorHandling(`/units/${unitId}/kpis?period=${period}`);
  }

  async getUnitKPITrends(unitId: string, period: string = '7D', metric: string = 'utilization'): Promise<{
    unit_id: string;
    period: string;
    metric: string;
    trends: Array<{
      date: string;
      value: number;
      timestamp: number;
    }>;
    timestamp: string;
  }> {
    return this.fetchWithErrorHandling(`/units/${unitId}/kpi-trends?period=${period}&metric=${metric}`);
  }

  async getUnitAlarms(unitId: string): Promise<{
    unit_id: string;
    alarms: Alarm[];
    total_count: number;
    timestamp: string;
  }> {
    return this.fetchWithErrorHandling(`/units/${unitId}/alarms`);
  }

  async getUnitStatus(unitId: string): Promise<{
    unit_id: string;
    status: UnitStatus;
    timestamp: string;
  }> {
    return this.fetchWithErrorHandling(`/units/${unitId}/status`);
  }

  // Utility method to check if Flask backend is available
  async isBackendAvailable(): Promise<boolean> {
    // In cloud environment, we know localhost won't work
    if (this.isCloudEnvironment()) {
      return false;
    }

    try {
      await this.healthCheck();
      return true;
    } catch {
      return false;
    }
  }

  // Debug method to check unit data availability
  async debugUnitData(unitId: string): Promise<{
    unit_id: number;
    asset_id: number;
    kpi_data: any[];
    alarm_data: any[];
    available_assets: any[];
    timestamp: string;
  }> {
    return this.fetchWithErrorHandling(`/debug/unit/${unitId}`);
  }

  // Debug method to test KPI trends query
  async debugKPITrendsTest(unitId: string): Promise<any> {
    return this.fetchWithErrorHandling(`/debug/kpi-trends-test/${unitId}`);
  }
}

export const apiService = new ApiService();
