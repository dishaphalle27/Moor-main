import { useState, useEffect } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { AlertTriangle, AlertCircle } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { cn } from "@/lib/utils";
import { apiService, Alarm } from "@/lib/api";

const getSeverityColor = (severity: Alarm["severity"]) => {
  switch (severity) {
    case "CRITICAL":
      return "bg-destructive text-destructive-foreground";
    case "WARNING":
      return "bg-warning text-warning-foreground";
    case "INFO":
      return "bg-info text-info-foreground";
    default:
      return "bg-muted text-muted-foreground";
  }
};

export default function ActiveSystemAlerts() {
  const [alarms, setAlarms] = useState<Alarm[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const loadRecentAlarms = async () => {
      setIsLoading(true);
      setError(null);

      try {
        const response = await apiService.getAlarms();
        // Show only first 5 recent alarms
        setAlarms(response.alarms.slice(0, 5));
      } catch (error) {
        console.error('Failed to load recent alarms:', error);
        const errorMessage = error instanceof Error ? error.message : 'Unknown error';
        setError(errorMessage);
      } finally {
        setIsLoading(false);
      }
    };

    loadRecentAlarms();
  }, []);

  if (isLoading) {
    return (
      <Card className="border-border">
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <AlertTriangle className="h-5 w-5 text-destructive" />
            <span>Recent Alarms</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-center py-8">
            <div className="animate-spin h-8 w-8 border-4 border-primary border-t-transparent rounded-full" />
            <span className="ml-2">Loading alarms...</span>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (error) {
    return (
      <Card className="border-border">
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <AlertTriangle className="h-5 w-5 text-destructive" />
            <span>Recent Alarms</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Alert className="border-destructive bg-destructive/10">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        </CardContent>
      </Card>
    );
  }

  if (alarms.length === 0) {
    return (
      <Card className="border-border">
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <AlertTriangle className="h-5 w-5 text-destructive" />
            <span>Recent Alarms</span>
          </CardTitle>
          <p className="text-sm text-muted-foreground">
            Latest alarm activity across all units
          </p>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8">
            <p className="text-muted-foreground">No recent alarms found</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="border-border">
      <CardHeader>
        <CardTitle className="flex items-center space-x-2">
          <AlertTriangle className="h-5 w-5 text-destructive" />
          <span>Recent Alarms</span>
        </CardTitle>
        <p className="text-sm text-muted-foreground">
          Latest alarm activity across all units
        </p>
      </CardHeader>
      <CardContent className="p-0">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-border bg-muted/50">
                <th className="text-left py-3 px-4 font-medium text-sm">Alert ID</th>
                <th className="text-left py-3 px-4 font-medium text-sm">Unit</th>
                <th className="text-left py-3 px-4 font-medium text-sm">Type</th>
                <th className="text-left py-3 px-4 font-medium text-sm">Severity</th>
                <th className="text-left py-3 px-4 font-medium text-sm">Status</th>
              </tr>
            </thead>
            <tbody>
              {alarms.map((alarm, index) => (
                <tr
                  key={alarm.id}
                  className={cn(
                    "border-b border-border hover:bg-muted/30",
                    index === alarms.length - 1 && "border-b-0"
                  )}
                >
                  <td className="py-3 px-4 text-sm font-mono">{alarm.id}</td>
                  <td className="py-3 px-4 text-sm">{alarm.unit}</td>
                  <td className="py-3 px-4 text-sm">{alarm.type}</td>
                  <td className="py-3 px-4">
                    <Badge
                      className={cn(
                        "text-xs font-medium px-2 py-1",
                        getSeverityColor(alarm.severity)
                      )}
                    >
                      {alarm.severity}
                    </Badge>
                  </td>
                  <td className="py-3 px-4">
                    <div className="flex items-center space-x-2">
                      <div className={cn(
                        "w-2 h-2 rounded-full",
                        alarm.status === 'Active' ? "bg-destructive" : "bg-muted"
                      )} />
                      <span className="text-sm">{alarm.status}</span>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>
  );
}
