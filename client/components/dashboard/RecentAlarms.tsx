import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { AlertCircle, ArrowRight } from "lucide-react";
import { apiService } from "@/lib/api";
import { useNavigate } from "react-router-dom";

interface RecentAlarm {
  id: string;
  type: string;
  description: string;
  severity: 0 | 1 | 2 | 3 | 4;
  status: "Active" | "Acknowledged" | "Cleared";
  unit: string;
  timestamp: string;
  acknowledgedBy?: string;
}

const severityConfig = {
  4: { label: "4-Critical", color: "bg-red-500", textColor: "text-red-500" },
  3: { label: "3-High", color: "bg-orange-500", textColor: "text-orange-500" },
  2: { label: "2-Medium", color: "bg-yellow-500", textColor: "text-yellow-500" },
  1: { label: "1-Low", color: "bg-blue-500", textColor: "text-blue-500" },
  0: { label: "0-Diagnostic", color: "bg-gray-500", textColor: "text-gray-500" },
};

const statusConfig = {
  Active: { color: "bg-red-100 text-red-800", dot: "bg-red-500" },
  Acknowledged: { color: "bg-yellow-100 text-yellow-800", dot: "bg-yellow-500" },
  Cleared: { color: "bg-green-100 text-green-800", dot: "bg-green-500" },
};

export default function RecentAlarms() {
  const [recentAlarms, setRecentAlarms] = useState<RecentAlarm[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isBackendAvailable, setIsBackendAvailable] = useState<boolean | null>(null);
  const navigate = useNavigate();

  // Check backend availability and load recent alarms
  useEffect(() => {
    const checkBackendAndLoadAlarms = async () => {
      setIsLoading(true);
      setError(null);

      try {
        const available = await apiService.isBackendAvailable();
        setIsBackendAvailable(available);
        
        if (available) {
          // Get last 5 alarms from the last 24 hours
          const response = await apiService.getAlarms({
            severity: "all",
            unit: "all", 
            status: "all",
            search: "",
          });
          
          // Filter for recent alarms (last 24 hours) and take first 5
          const now = new Date();
          const yesterday = new Date(now.getTime() - 24 * 60 * 60 * 1000);
          
          const recent = response.alarms
            .filter(alarm => new Date(alarm.timestamp) >= yesterday)
            .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
            .slice(0, 5);
            
          setRecentAlarms(recent);
        } else {
          // Mock data for demo
          const mockAlarms: RecentAlarm[] = [
            {
              id: "ALM-001",
              type: "Tension Exceeded",
              description: "Chain tension exceeded safe operating limits",
              severity: 3,
              status: "Active",
              unit: "MoorUnit1",
              timestamp: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString().slice(0, 19).replace("T", " "),
            },
            {
              id: "ALM-002",
              type: "System Check",
              description: "Routine system health check completed",
              severity: 0,
              status: "Cleared",
              unit: "MoorUnit2",
              timestamp: new Date(Date.now() - 4 * 60 * 60 * 1000).toISOString().slice(0, 19).replace("T", " "),
            },
            {
              id: "ALM-003",
              type: "Temperature Warning",
              description: "Motor temperature approaching critical threshold",
              severity: 2,
              status: "Acknowledged",
              unit: "MoorUnit1",
              timestamp: new Date(Date.now() - 6 * 60 * 60 * 1000).toISOString().slice(0, 19).replace("T", " "),
              acknowledgedBy: "Operator",
            },
          ];
          setRecentAlarms(mockAlarms);
        }
      } catch (error) {
        console.error("Failed to load recent alarms:", error);
        setError("Failed to load recent alarms");
      } finally {
        setIsLoading(false);
      }
    };

    checkBackendAndLoadAlarms();
  }, []);

  const formatTimestamp = (timestamp: string) => {
    const date = new Date(timestamp);
    return date.toLocaleString();
  };

  const handleViewAllAlarms = () => {
    navigate("/alarms");
  };

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
        <div>
          <CardTitle className="text-lg font-semibold">Recent Alarms</CardTitle>
          <CardDescription>
            Latest alarms from the last 24 hours
          </CardDescription>
        </div>
        <Button variant="outline" size="sm" onClick={handleViewAllAlarms}>
          View All
          <ArrowRight className="h-4 w-4 ml-2" />
        </Button>
      </CardHeader>
      
      <CardContent>
        {/* Backend Status Alert */}
        {isBackendAvailable === false && (
          <Alert className="border-info bg-info/10 mb-4">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription className="text-sm">
              Demo data shown. Connect to Flask backend for real alarm data.
            </AlertDescription>
          </Alert>
        )}

        {/* Error Alert */}
        {error && (
          <Alert className="border-destructive bg-destructive/10 mb-4">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        {/* Loading State */}
        {isLoading ? (
          <div className="flex items-center justify-center py-8">
            <div className="animate-spin h-6 w-6 border-2 border-primary border-t-transparent rounded-full" />
            <span className="ml-2 text-sm">Loading recent alarms...</span>
          </div>
        ) : recentAlarms.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            <AlertCircle className="h-8 w-8 mx-auto mb-2 opacity-50" />
            <p>No recent alarms in the last 24 hours</p>
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Alert ID</TableHead>
                <TableHead>Unit</TableHead>
                <TableHead>Severity</TableHead>
                <TableHead>Timestamp</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {recentAlarms.map((alarm) => (
                <TableRow key={alarm.id}>
                  <TableCell className="font-medium">{alarm.id}</TableCell>
                  <TableCell>{alarm.unit}</TableCell>
                  <TableCell>
                    <Badge
                      variant="outline"
                      className={`${severityConfig[alarm.severity].textColor} border-current`}
                    >
                      {severityConfig[alarm.severity].label}
                    </Badge>
                  </TableCell>
                  <TableCell>{formatTimestamp(alarm.timestamp)}</TableCell>
                  <TableCell>
                    <Badge
                      variant="secondary"
                      className={`${statusConfig[alarm.status].color}`}
                    >
                      {alarm.status}
                    </Badge>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  );
}
