import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { AlertTriangle, Clock, CheckCircle, Eye, AlertCircle } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { cn } from "@/lib/utils";
import { apiService, Alarm } from "@/lib/api";

interface UnitAlarmHistoryProps {
  unitId: string;
}

const getSeverityColor = (severity: Alarm["severity"]) => {
  switch (severity) {
    case 4: // critical
      return "bg-destructive text-destructive-foreground";
    case 3: // high
      return "bg-warning text-warning-foreground";
    case 2: // medium
      return "bg-info text-info-foreground";
    case 1: // low
      return "bg-muted text-muted-foreground";
    case 0: // diagnostic
      return "bg-secondary text-secondary-foreground";
    default:
      return "bg-muted text-muted-foreground";
  }
};

const getSeverityLabel = (severity: Alarm["severity"]) => {
  switch (severity) {
    case 4: return "4-Critical";
    case 3: return "3-High";
    case 2: return "2-Medium";
    case 1: return "1-Low";
    case 0: return "0-Diagnostic";
    default: return "Unknown";
  }
};

const getStatusColor = (status: Alarm["status"]) => {
  switch (status) {
    case "Active":
      return "text-destructive";
    case "Acknowledged":
      return "text-warning";
    case "Cleared":
      return "text-success";
    default:
      return "text-muted-foreground";
  }
};

const getStatusIcon = (status: Alarm["status"]) => {
  switch (status) {
    case "Active":
      return <div className="w-2 h-2 bg-destructive rounded-full animate-pulse" />;
    case "Acknowledged":
      return <Clock className="h-3 w-3 text-warning" />;
    case "Cleared":
      return <CheckCircle className="h-3 w-3 text-success" />;
    default:
      return <div className="w-2 h-2 bg-muted rounded-full" />;
  }
};

export default function UnitAlarmHistory({ unitId }: UnitAlarmHistoryProps) {
  const [alarms, setAlarms] = useState<Alarm[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const loadUnitAlarms = async () => {
      setIsLoading(true);
      setError(null);

      try {
        console.log(`Loading alarms for unit ${unitId}...`);
        const response = await apiService.getUnitAlarms(unitId);
        console.log('Unit alarms response:', response);

        if (response.alarms) {
          setAlarms(response.alarms);
          console.log(`Loaded ${response.alarms.length} alarms for unit ${unitId}`);
        } else {
          console.warn('No alarms property in response');
          setAlarms([]);
        }
      } catch (error) {
        console.error('Failed to load unit alarms:', error);
        const errorMessage = error instanceof Error ? error.message : 'Unknown error';
        setError(`Failed to load alarms: ${errorMessage}`);

        // Check if it's a Flask backend connection issue
        if (errorMessage.includes('Flask backend')) {
          setError('Flask backend is not running. Please start the Flask server at http://localhost:5000 to see alarm data.');
        }
      } finally {
        setIsLoading(false);
      }
    };

    loadUnitAlarms();
  }, [unitId]);

  const handleAcknowledge = async (alarmIds: string[]) => {
    try {
      console.log('Acknowledging alarms:', alarmIds);
      for (const alarmId of alarmIds) {
        await apiService.acknowledgeAlarm(alarmId);
      }

      // Reload alarms after acknowledgment
      const response = await apiService.getUnitAlarms(unitId);
      setAlarms(response.alarms);
      console.log('Alarms acknowledged successfully');
    } catch (error) {
      console.error('Failed to acknowledge alarms:', error);
      setError(`Failed to acknowledge alarm: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  };

  const handleViewDetails = (alarm: Alarm) => {
    console.log('Viewing details for alarm:', alarm);
    // For now, show alert with alarm details
    alert(`Alarm Details:\n\nID: ${alarm.id}\nType: ${alarm.type}\nSeverity: ${alarm.severity}\nDescription: ${alarm.description}\nTimestamp: ${alarm.timestamp}\nStatus: ${alarm.status}`);
  };

  const handleRefresh = async () => {
    console.log('Manually refreshing alarms...');
    const loadUnitAlarms = async () => {
      setIsLoading(true);
      setError(null);

      try {
        console.log(`Loading alarms for unit ${unitId}...`);
        const response = await apiService.getUnitAlarms(unitId);
        console.log('Unit alarms response:', response);

        if (response.alarms) {
          setAlarms(response.alarms);
          console.log(`Loaded ${response.alarms.length} alarms for unit ${unitId}`);
        } else {
          console.warn('No alarms property in response');
          setAlarms([]);
        }
      } catch (error) {
        console.error('Failed to load unit alarms:', error);
        const errorMessage = error instanceof Error ? error.message : 'Unknown error';
        setError(`Failed to load alarms: ${errorMessage}`);

        // Check if it's a Flask backend connection issue
        if (errorMessage.includes('Flask backend')) {
          setError('Flask backend is not running. Please start the Flask server at http://localhost:5000 to see alarm data.');
        }
      } finally {
        setIsLoading(false);
      }
    };

    await loadUnitAlarms();
  };

  if (isLoading) {
    return (
      <Card className="border-border">
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <AlertTriangle className="h-5 w-5 text-destructive" />
            <span>Unit Alarm History</span>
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
            <span>Unit Alarm History</span>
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
            <span>Unit Alarm History</span>
          </CardTitle>
          <p className="text-sm text-muted-foreground">
            Recent alarm activity for MoorUnit {unitId}
          </p>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8">
            <AlertTriangle className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
            <h3 className="text-lg font-semibold mb-2">No Alarms Found</h3>
            <p className="text-muted-foreground">
              No alarm history found for this unit.
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="border-border">
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="flex items-center space-x-2">
              <AlertTriangle className="h-5 w-5 text-destructive" />
              <span>Unit Alarm History</span>
            </CardTitle>
            <p className="text-sm text-muted-foreground">
              Recent alarm activity for MoorUnit {unitId} ({alarms.length} alarms)
            </p>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={handleRefresh}
            disabled={isLoading}
          >
            {isLoading ? 'Loading...' : 'Refresh'}
          </Button>
        </div>
      </CardHeader>
      <CardContent className="p-0">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-border bg-muted/50">
                <th className="text-left py-3 px-4 font-medium text-sm">Alert ID</th>
                <th className="text-left py-3 px-4 font-medium text-sm">Type</th>
                <th className="text-left py-3 px-4 font-medium text-sm">Severity</th>
                <th className="text-left py-3 px-4 font-medium text-sm">Timestamp</th>
                <th className="text-left py-3 px-4 font-medium text-sm">Duration</th>
                <th className="text-left py-3 px-4 font-medium text-sm">Status</th>
                <th className="text-left py-3 px-4 font-medium text-sm">Actions</th>
              </tr>
            </thead>
            <tbody>
              {alarms.map((alarm, index) => (
                <tr
                  key={`${alarm.id}-${index}`}
                  className={cn(
                    "border-b border-border hover:bg-muted/30 transition-colors",
                    index === alarms.length - 1 && "border-b-0"
                  )}
                >
                  <td className="py-3 px-4 text-sm font-mono font-medium">{alarm.id}</td>
                  <td className="py-3 px-4 text-sm max-w-xs">
                    <div>
                      <div className="font-medium">{alarm.type}</div>
                      {alarm.description && (
                        <div className="text-muted-foreground text-xs mt-1 truncate">
                          {alarm.description}
                        </div>
                      )}
                    </div>
                  </td>
                  <td className="py-3 px-4">
                    <Badge
                      className={cn(
                        "text-xs font-medium px-2 py-1",
                        getSeverityColor(alarm.severity)
                      )}
                    >
                      {getSeverityLabel(alarm.severity)}
                    </Badge>
                  </td>
                  <td className="py-3 px-4 text-sm font-mono">{alarm.timestamp}</td>
                  <td className="py-3 px-4 text-sm">{alarm.duration}</td>
                  <td className="py-3 px-4">
                    <div className="flex items-center space-x-2">
                      {getStatusIcon(alarm.status)}
                      <span className={cn("text-sm font-medium", getStatusColor(alarm.status))}>
                        {alarm.status}
                      </span>
                    </div>
                    {alarm.acknowledgedBy && (
                      <div className="text-xs text-muted-foreground mt-1">
                        by {alarm.acknowledgedBy}
                      </div>
                    )}
                  </td>
                  <td className="py-3 px-4">
                    <div className="flex space-x-2">
                      {alarm.status === "Active" && (
                        <Button
                          variant="outline"
                          size="sm"
                          className="text-xs h-7"
                          onClick={() => handleAcknowledge([alarm.id])}
                        >
                          <CheckCircle className="h-3 w-3 mr-1" />
                          Acknowledge
                        </Button>
                      )}
                      <Button
                        variant="outline"
                        size="sm"
                        className="text-xs h-7"
                        onClick={() => handleViewDetails(alarm)}
                      >
                        <Eye className="h-3 w-3 mr-1" />
                        Details
                      </Button>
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
