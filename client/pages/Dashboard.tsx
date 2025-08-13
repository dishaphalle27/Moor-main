import { useState, useEffect } from "react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { AlertCircle, Info } from "lucide-react";
import UnitStatus from "@/components/dashboard/UnitStatus";
import ActiveSystemAlerts from "@/components/dashboard/ActiveSystemAlerts";
import { apiService } from "@/lib/api";

interface UnitStatusData {
  unitName: string;
  status: "functional" | "offline";
  lastUpdate: string;
  currentState: string;
}

export default function Dashboard() {
  const [unitStatuses, setUnitStatuses] = useState<UnitStatusData[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isCloudEnvironment, setIsCloudEnvironment] = useState(false);
  const [nextRefresh, setNextRefresh] = useState<number>(30);

  // Check if running in cloud environment
  useEffect(() => {
    const isCloud = typeof window !== 'undefined' &&
                   (window.location.hostname.includes('fly.dev') ||
                    window.location.hostname.includes('vercel.app') ||
                    window.location.hostname.includes('netlify.app') ||
                    window.location.hostname !== 'localhost');
    setIsCloudEnvironment(isCloud);
  }, []);

  // Load unit statuses from API
  useEffect(() => {
    const loadUnitStatuses = async () => {
      // Only show loading spinner on initial load
      if (unitStatuses.length === 0) {
        setIsLoading(true);
      }
      setError(null);

      try {
        const [unit1Response, unit2Response] = await Promise.all([
          apiService.getUnitStatus("1"),
          apiService.getUnitStatus("2")
        ]);

        const statuses: UnitStatusData[] = [
          {
            unitName: "MoorUnit 1",
            status: unit1Response.status.status === "offline" ? "offline" : "functional",
            lastUpdate: unit1Response.status.last_update,
            currentState: unit1Response.status.current_state || "unknown",
          },
          {
            unitName: "MoorUnit 2",
            status: unit2Response.status.status === "offline" ? "offline" : "functional",
            lastUpdate: unit2Response.status.last_update,
            currentState: unit2Response.status.current_state || "unknown",
          },
        ];

        setUnitStatuses(statuses);
      } catch (error) {
        console.error('Failed to load unit statuses:', error);
        const errorMessage = error instanceof Error ? error.message : 'Unknown error';
        setError(errorMessage);
      } finally {
        setIsLoading(false);
      }
    };

    // Initial load
    loadUnitStatuses();

    // Set up auto-refresh every 30 seconds for real-time updates
    const refreshInterval = setInterval(() => {
      loadUnitStatuses();
      setNextRefresh(30); // Reset countdown
    }, 30000);

    // Cleanup interval on component unmount
    return () => clearInterval(refreshInterval);
  }, []);

  // Countdown timer for next refresh
  useEffect(() => {
    const countdownInterval = setInterval(() => {
      setNextRefresh(prev => prev > 0 ? prev - 1 : 30);
    }, 1000);

    return () => clearInterval(countdownInterval);
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
            <p className="text-muted-foreground">
              Mooring Equipment Performance Overview
            </p>
          </div>
          <div className="text-sm text-muted-foreground">
            Next refresh in: {Math.floor(nextRefresh / 60)}:{(nextRefresh % 60).toString().padStart(2, '0')}
          </div>
        </div>
      </div>

      {/* Cloud Environment Information */}
      {isCloudEnvironment && (
        <Alert className="border-blue-200 bg-blue-50 text-blue-800">
          <Info className="h-4 w-4" />
          <AlertDescription>
            <strong>Demo Mode:</strong> You're viewing the dashboard in a cloud environment.
            To connect to your MySQL databases and view real data, download this project and run it locally with your Flask backend.
          </AlertDescription>
        </Alert>
      )}

      {/* Error Alert */}
      {error && (
        <Alert className="border-destructive bg-destructive/10">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {/* Unit Status Cards */}
      <div>
        <h2 className="text-xl font-semibold mb-4">Unit Status</h2>
        {isLoading ? (
          <div className="flex items-center justify-center py-8">
            <div className="animate-spin h-8 w-8 border-4 border-primary border-t-transparent rounded-full" />
            <span className="ml-2">Loading unit statuses...</span>
          </div>
        ) : (
          <div className="grid gap-4 grid-cols-2">
            {unitStatuses.map((unit, index) => (
              <UnitStatus
                key={index}
                unitName={unit.unitName}
                status={unit.status}
                lastUpdate={unit.lastUpdate}
                currentState={unit.currentState}
              />
            ))}
          </div>
        )}
      </div>

      {/* Active System Alerts */}
      <ActiveSystemAlerts />
    </div>
  );
}
