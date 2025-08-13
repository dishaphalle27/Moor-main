import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, AreaChart, Area } from "recharts";
import { Activity, TrendingUp, AlertCircle, AlertTriangle } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { apiService } from "@/lib/api";

interface UnitKPIGraphsProps {
  unitId: string;
}


export default function UnitKPIGraphs({ unitId }: UnitKPIGraphsProps) {
  const [chartData, setChartData] = useState<any[]>([]);
  const [selectedMetric, setSelectedMetric] = useState("utilization");
  const [selectedPeriod, setSelectedPeriod] = useState("7D");
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const loadKPITrends = async () => {
      setIsLoading(true);
      setError(null);

      try {
        const response = await apiService.getUnitKPITrends(unitId, selectedPeriod, selectedMetric);

        // Only use real MySQL data - no fallbacks
        if (response.trends && response.trends.length > 0) {
          const processedData = response.trends.map(item => ({
            date: item.date,
            value: item.value,
            timestamp: item.timestamp
          }));
          setChartData(processedData);
          setError(null); // Clear any previous errors
        } else {
          // No real data available from MySQL
          setChartData([]);
          setError(`No ${selectedMetric} trend data found for Unit ${unitId} in the selected time period. Try a different metric or time period.`);
        }
      } catch (error) {
        console.error('Failed to load KPI trends:', error);
        const errorMessage = error instanceof Error ? error.message : 'Unknown error';
        setError(`Failed to connect to MySQL database: ${errorMessage}`);
        setChartData([]); // No data on error
      } finally {
        setIsLoading(false);
      }
    };

    loadKPITrends();
  }, [unitId, selectedPeriod, selectedMetric]);

  const metricOptions = [
    { value: "utilization", label: "Unit Utilization", unit: "%" },
    { value: "availability", label: "Unit Availability", unit: "%" },
    { value: "mtbf", label: "MTBF", unit: " hrs" },
  ];

  const periodOptions = [
    { value: "1D", label: "1 Day" },
    { value: "7D", label: "7 Days" },
    
  ];

  const currentMetric = metricOptions.find(m => m.value === selectedMetric);
  const currentPeriod = periodOptions.find(p => p.value === selectedPeriod);

  if (isLoading) {
    return (
      <div className="space-y-4">
        <h3 className="text-lg font-semibold">KPI Trends</h3>
        <div className="flex items-center justify-center py-8">
          <div className="animate-spin h-8 w-8 border-4 border-primary border-t-transparent rounded-full" />
          <span className="ml-2">Loading KPI data...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-row items-center justify-between">
        <h3 className="text-lg font-semibold">KPI Trends</h3>
        <div className="flex items-center space-x-2">
          <Select value={selectedPeriod} onValueChange={setSelectedPeriod}>
            <SelectTrigger className="w-[120px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {periodOptions.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={selectedMetric} onValueChange={setSelectedMetric}>
            <SelectTrigger className="w-[200px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {metricOptions.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {error && (
        <Alert className="border-warning bg-warning/10">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {/* Main KPI Trend Chart */}
      <Card className="border-border">
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <TrendingUp className="h-5 w-5" />
            <span>{currentMetric?.label} - {currentPeriod?.label} Trend</span>
            {!error && chartData.length > 0 && <span className="text-xs text-success ml-2">(Live MySQL Data)</span>}
          </CardTitle>
        </CardHeader>
        <CardContent>
          {chartData.length === 0 ? (
            <div className="h-80 flex items-center justify-center">
              <div className="text-center">
                <AlertTriangle className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                <h3 className="text-lg font-semibold mb-2">No MySQL Data Available</h3>
                <p className="text-muted-foreground max-w-md">
                  {error || "No real-time KPI data found in MySQL database for this unit and time period. Please ensure your Flask backend is running and connected to MySQL."}
                </p>
              </div>
            </div>
          ) : (
            <div className="h-80">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData}>
                  <defs>
                    <linearGradient id="colorValue" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.8}/>
                      <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0.1}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                  <XAxis
                    dataKey="date"
                    className="text-xs"
                    tickFormatter={(value) => {
                      const date = new Date(value);
                      if (selectedPeriod === "1D") {
                        return date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
                      }
                      return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
                    }}
                  />
                  <YAxis className="text-xs" />
                  <Tooltip
                    labelFormatter={(value) => {
                      const date = new Date(value);
                      if (selectedPeriod === "1D") {
                        return date.toLocaleString('en-US', {
                          month: 'short',
                          day: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit'
                        });
                      }
                      return date.toLocaleDateString('en-US', {
                        weekday: 'short',
                        month: 'short',
                        day: 'numeric'
                      });
                    }}
                    formatter={(value: number) => [
                      `${value.toFixed(1)}${currentMetric?.unit}`,
                      currentMetric?.label
                    ]}
                    contentStyle={{
                      backgroundColor: 'hsl(var(--background))',
                      border: '1px solid hsl(var(--border))',
                      borderRadius: '6px',
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="value"
                    stroke="hsl(var(--primary))"
                    fillOpacity={1}
                    fill="url(#colorValue)"
                    strokeWidth={2}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
