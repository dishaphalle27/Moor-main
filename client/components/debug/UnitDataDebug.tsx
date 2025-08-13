import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { AlertCircle, Bug } from "lucide-react";
import { apiService } from "@/lib/api";

export default function UnitDataDebug() {
  const [debugData, setDebugData] = useState<any>(null);
  const [dbConnectionData, setDbConnectionData] = useState<any>(null);
  const [kpiTrendsData, setKpiTrendsData] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const testDatabaseConnections = async () => {
    setIsLoading(true);
    setError(null);

    try {
      const data = await apiService.testDatabaseConnections();
      setDbConnectionData(data);
    } catch (error) {
      console.error('Database test failed:', error);
      setError(error instanceof Error ? error.message : 'Unknown error');
    } finally {
      setIsLoading(false);
    }
  };

  const testKPITrends = async (unitId: string) => {
    setIsLoading(true);
    setError(null);

    try {
      const data = await apiService.debugKPITrendsTest(unitId);
      setKpiTrendsData(data);
    } catch (error) {
      console.error('KPI trends test failed:', error);
      setError(error instanceof Error ? error.message : 'Unknown error');
    } finally {
      setIsLoading(false);
    }
  };

  const debugUnit = async (unitId: string) => {
    setIsLoading(true);
    setError(null);

    try {
      const data = await apiService.debugUnitData(unitId);
      setDebugData(data);
    } catch (error) {
      console.error('Debug failed:', error);
      setError(error instanceof Error ? error.message : 'Unknown error');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Card className="border-border">
      <CardHeader>
        <CardTitle className="flex items-center space-x-2">
          <Bug className="h-5 w-5" />
          <span>Unit Data Debug</span>
        </CardTitle>
        <p className="text-sm text-muted-foreground">
          Debug data availability for each unit
        </p>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex flex-wrap gap-2">
          <Button
            onClick={testDatabaseConnections}
            disabled={isLoading}
            variant="default"
            size="sm"
          >
            Test Database Connections
          </Button>
          <Button
            onClick={() => debugUnit("1")}
            disabled={isLoading}
            variant="outline"
            size="sm"
          >
            Debug Unit 1
          </Button>
          <Button
            onClick={() => debugUnit("2")}
            disabled={isLoading}
            variant="outline"
            size="sm"
          >
            Debug Unit 2
          </Button>
          <Button
            onClick={() => testKPITrends("1")}
            disabled={isLoading}
            variant="secondary"
            size="sm"
          >
            Test KPI Trends Unit 1
          </Button>
          <Button
            onClick={() => testKPITrends("2")}
            disabled={isLoading}
            variant="secondary"
            size="sm"
          >
            Test KPI Trends Unit 2
          </Button>
        </div>

        {isLoading && (
          <div className="flex items-center justify-center py-4">
            <div className="animate-spin h-6 w-6 border-4 border-primary border-t-transparent rounded-full" />
            <span className="ml-2">Loading debug data...</span>
          </div>
        )}

        {error && (
          <Alert className="border-destructive bg-destructive/10">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        {/* Database Connection Results */}
        {dbConnectionData && (
          <div className="space-y-4">
            <h4 className="font-semibold mb-2">Database Connection Test Results</h4>
            <div className="grid gap-4">
              {Object.entries(dbConnectionData.database_connections || {}).map(([db, status]: [string, any]) => (
                <div key={db}>
                  <h5 className="font-medium text-sm mb-1">{db}:</h5>
                  <div className="bg-muted p-2 rounded text-xs font-mono">
                    {Array.isArray(status) ? (
                      status.map((item: string, idx: number) => <div key={idx}>{item}</div>)
                    ) : (
                      <div>{String(status)}</div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* KPI Trends Test Results */}
        {kpiTrendsData && (
          <div className="space-y-4">
            <h4 className="font-semibold mb-2">KPI Trends Test Results for Unit {kpiTrendsData.unit_id}</h4>
            <div className="grid gap-4">
              <div>
                <h5 className="font-medium text-sm mb-1">Query Parameters:</h5>
                <div className="bg-muted p-2 rounded text-xs font-mono">
                  <div>Asset ID: {kpiTrendsData.asset_id}</div>
                  <div>Metric Searched: {kpiTrendsData.metric_searched}</div>
                  <div>Period: {kpiTrendsData.period} ({kpiTrendsData.days_back} days back)</div>
                </div>
              </div>

              <div>
                <h5 className="font-medium text-sm mb-1">Available KPIs for this Asset:</h5>
                <div className="bg-muted p-2 rounded text-xs font-mono max-h-32 overflow-y-auto">
                  {kpiTrendsData.available_kpis_for_asset?.length > 0 ? (
                    kpiTrendsData.available_kpis_for_asset.map((kpi: any, idx: number) => (
                      <div key={idx}>{kpi.kpi_name}: {kpi.count} records</div>
                    ))
                  ) : (
                    <div>No KPIs found for Asset {kpiTrendsData.asset_id}</div>
                  )}
                </div>
              </div>

              <div>
                <h5 className="font-medium text-sm mb-1">Query Results:</h5>
                <div className="bg-muted p-2 rounded text-xs font-mono max-h-32 overflow-y-auto">
                  {kpiTrendsData.query_result?.length > 0 ? (
                    kpiTrendsData.query_result.map((result: any, idx: number) => (
                      <div key={idx}>
                        Date: {result.created_at}, Value: {result.kpi_result}, KPI: {result.kpi_name}
                      </div>
                    ))
                  ) : kpiTrendsData.query_result?.error ? (
                    <div>Error: {kpiTrendsData.query_result.error}</div>
                  ) : (
                    <div>No data found for the specified metric and time period</div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Unit Debug Results */}
        {debugData && (
          <div className="space-y-4">
            <div>
              <h4 className="font-semibold mb-2">Unit {debugData.unit_id} Debug Results</h4>

              <div className="grid gap-4">
                <div>
                  <h5 className="font-medium text-sm mb-1">Available Assets in Database:</h5>
                  <div className="bg-muted p-2 rounded text-xs font-mono">
                    {debugData.available_assets?.length > 0 ? (
                      debugData.available_assets.map((asset: any, idx: number) => (
                        <div key={idx}>
                          Asset ID: {asset.asset_id}, Records: {asset.total_records}
                        </div>
                      ))
                    ) : (
                      <div>No assets found</div>
                    )}
                  </div>
                </div>

                <div>
                  <h5 className="font-medium text-sm mb-1">KPI Data for Unit {debugData.unit_id}:</h5>
                  <div className="bg-muted p-2 rounded text-xs font-mono max-h-32 overflow-y-auto">
                    {debugData.kpi_data?.length > 0 ? (
                      debugData.kpi_data.map((kpi: any, idx: number) => (
                        <div key={idx}>
                          {kpi.kpi_name}: {kpi.record_count} records, avg: {kpi.avg_value?.toFixed(2)}
                        </div>
                      ))
                    ) : (
                      <div>No KPI data found for Unit {debugData.unit_id}</div>
                    )}
                  </div>
                </div>

                <div>
                  <h5 className="font-medium text-sm mb-1">Alarm Data for Unit {debugData.unit_id}:</h5>
                  <div className="bg-muted p-2 rounded text-xs font-mono max-h-32 overflow-y-auto">
                    {debugData.alarm_data?.length > 0 ? (
                      debugData.alarm_data.map((alarm: any, idx: number) => (
                        <div key={idx}>
                          Source: {alarm.source}, Alarms: {alarm.alarm_count}
                        </div>
                      ))
                    ) : (
                      <div>No alarm data found for Unit {debugData.unit_id}</div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
