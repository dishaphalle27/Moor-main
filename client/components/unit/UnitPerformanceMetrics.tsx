import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { TrendingUp, TrendingDown, Activity, Clock, Gauge, AlertCircle } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { cn } from "@/lib/utils";
import { apiService } from "@/lib/api";

interface MetricData {
  current: number;
  previous: number;
  unit: string;
  target?: number;
}

interface UnitPerformanceMetricsProps {
  unitId: string;
  timePeriod?: string;
}

export default function UnitPerformanceMetrics({ unitId, timePeriod = "7D" }: UnitPerformanceMetricsProps) {
  const [metrics, setMetrics] = useState<{
    utilization: MetricData;
    availability: MetricData;
    mtbf: MetricData;
  } | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const loadKPIs = async () => {
      setIsLoading(true);
      setError(null);

      try {
        const response = await apiService.getUnitKPIs(unitId, timePeriod);
        const kpis = response.kpis;

        // Check if we actually got any data
        const hasData = kpis.utilization > 0 || kpis.availability > 0 || kpis.mtbf > 0;

        if (!hasData && response.raw_data && response.raw_data.length === 0) {
          setError(`No KPI data found in database for Unit ${unitId}. This unit may not have any recorded performance metrics.`);
        }

        const metricsData = {
          utilization: { current: kpis.utilization || 0, previous: 0, unit: "%", target: 85 },
          availability: { current: kpis.availability || 0, previous: 0, unit: "%", target: 95 },
          mtbf: { current: kpis.mtbf || 0, previous: 0, unit: " hrs", target: 150 },
        };

        setMetrics(metricsData);
      } catch (error) {
        console.error('Failed to load KPIs:', error);
        const errorMessage = error instanceof Error ? error.message : 'Unknown error';
        setError(`Failed to load KPIs for Unit ${unitId}: ${errorMessage}`);
      } finally {
        setIsLoading(false);
      }
    };

    loadKPIs();
  }, [unitId, timePeriod]);

  if (isLoading) {
    return (
      <div className="space-y-4">
        <h3 className="text-lg font-semibold">Performance Metrics</h3>
        <div className="flex items-center justify-center py-8">
          <div className="animate-spin h-8 w-8 border-4 border-primary border-t-transparent rounded-full" />
          <span className="ml-2">Loading metrics...</span>
        </div>
      </div>
    );
  }

  if (!metrics) {
    return (
      <div className="space-y-4">
        <h3 className="text-lg font-semibold">Performance Metrics</h3>
        <Alert className="border-destructive bg-destructive/10">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>Failed to load performance metrics.</AlertDescription>
        </Alert>
      </div>
    );
  }

  const getChangeIndicator = (current: number, previous: number, isReverse = false) => {
    const change = current - previous;
    const isPositive = isReverse ? change < 0 : change > 0;
    // Avoid division by zero
    const percentage = previous !== 0 ? Math.abs((change / previous) * 100) : 0;

    return {
      isPositive,
      value: percentage,
      icon: isPositive ? TrendingUp : TrendingDown,
      color: isPositive ? "text-success" : "text-destructive",
    };
  };

  const getTargetStatus = (current: number, target: number, isReverse = false) => {
    const meetsTarget = isReverse ? current <= target : current >= target;
    return {
      meetsTarget,
      color: meetsTarget ? "text-success" : "text-warning",
      text: meetsTarget ? "Target Met" : "Below Target",
    };
  };

  // Added `isReverse` flag explicitly here
  const metricCards = [
    {
      title: "Unit Utilization",
      icon: Gauge,
      data: metrics.utilization,
      description: "Active mooring time ratio",
      isReverse: false,
    },
    {
      title: "Unit Availability",
      icon: Activity,
      data: metrics.availability,
      description: "Operational readiness",
      isReverse: false,
    },
    {
      title: "MTBF",
      icon: Clock,
      data: metrics.mtbf,
      description: "Mean Time Between Failures",
      isReverse: true, // e.g. maybe lower MTBF is worse, so reverse logic
    },
  ];

  return (
    <div className="space-y-4">
      <h3 className="text-lg font-semibold">Performance Metrics</h3>

      {error && (
        <Alert className="border-warning bg-warning/10">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      <div className="grid gap-4 grid-cols-3">
        {metricCards.map((metric) => {
          const Icon = metric.icon;
          const change = getChangeIndicator(
            metric.data.current,
            metric.data.previous,
            metric.isReverse
          );
          const target = metric.data.target
            ? getTargetStatus(metric.data.current, metric.data.target, metric.isReverse)
            : null;

          return (
            <Card key={metric.title} className="border-border">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  {metric.title}
                </CardTitle>
                <Icon className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {metric.data.current}
                  {metric.data.unit}
                </div>
                <div className="flex items-center justify-between mt-2">
                  <div className="flex items-center space-x-1">
                    <change.icon className={cn("h-3 w-3", change.color)} />
                    <span className={cn("text-xs", change.color)}>
                      {change.value.toFixed(1)}%
                    </span>
                  </div>
                  {target && (
                    <Badge variant={target.meetsTarget ? "default" : "secondary"} className="text-xs">
                      {target.text}
                    </Badge>
                  )}
                </div>
                <p className="text-xs text-muted-foreground mt-1">{metric.description}</p>
                {metric.data.target && (
                  <p className="text-xs text-muted-foreground">
                    Target: {metric.data.target}
                    {metric.data.unit}
                  </p>
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
