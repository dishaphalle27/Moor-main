import { useState, useMemo, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { RefreshCw, Download, Settings, AlertCircle } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import AlarmFiltersComponent, { AlarmFilters } from "@/components/alarms/AlarmFilters";
import AlarmTable, { Alarm } from "@/components/alarms/AlarmTable";
import AlarmDetailsModal from "@/components/alarms/AlarmDetailsModal";
import { apiService } from "@/lib/api";

export default function Alarms() {
  const [filters, setFilters] = useState<AlarmFilters>({
    search: "",
    severity: "all",
    unit: "all",
    status: "all",
    dateRange: "all",
  });
  const [selectedAlarm, setSelectedAlarm] = useState<Alarm | null>(null);
  const [isDetailsModalOpen, setIsDetailsModalOpen] = useState(false);
  const [alarms, setAlarms] = useState<Alarm[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isBackendAvailable, setIsBackendAvailable] = useState<boolean | null>(null);

  // Check backend availability on component mount
  useEffect(() => {
    const checkBackend = async () => {
      const available = await apiService.isBackendAvailable();
      setIsBackendAvailable(available);
      if (!available) {
        const isCloud = typeof window !== "undefined" &&
          (window.location.hostname.includes("fly.dev") ||
            window.location.hostname !== "localhost");
        if (isCloud) {
          setError(
            "Cannot connect to Flask backend from cloud environment. Please run the dashboard locally to connect to your MySQL databases."
          );
        } else {
          setError(
            "Flask backend is not available. Please start the Flask server at http://localhost:5000"
          );
        }
      }
    };
    checkBackend();
  }, []);

  // Load alarms from API
  const loadAlarms = async () => {
    setIsLoading(true);
    setError(null);

    try {
      const response = await apiService.getAlarms({
        severity: filters.severity,
        unit: filters.unit,
        status: filters.status,
        search: filters.search,
      });
      setAlarms(response.alarms);
    } catch (error) {
      console.error("Failed to load alarms:", error);
      const errorMessage = error instanceof Error ? error.message : "Unknown error";
      setError(errorMessage);
    } finally {
      setIsLoading(false);
    }
  };

  // Load alarms on component mount and when filters change
  useEffect(() => {
    if (isBackendAvailable !== false) {
      loadAlarms();
    }
  }, [filters, isBackendAvailable]);

  // Filter alarms based on current filters (for mock data)
  const filteredAlarms = useMemo(() => {
    return alarms.filter((alarm) => {
      if (filters.search) {
        const searchLower = filters.search.toLowerCase();
        const matchesSearch =
          alarm.id.toLowerCase().includes(searchLower) ||
          alarm.type.toLowerCase().includes(searchLower) ||
          alarm.description.toLowerCase().includes(searchLower);
        if (!matchesSearch) return false;
      }
      return true;
    });
  }, [alarms, filters]);

  // Handler for multiple alarms
  const handleAcknowledgeMultiple = async (alarmIds: string[]) => {
    try {
      if (isBackendAvailable) {
        for (const alarmId of alarmIds) {
          await apiService.acknowledgeAlarm(alarmId);
        }
      }

      setAlarms((prev) =>
        prev.map((alarm) =>
          alarmIds.includes(alarm.id)
            ? {
                ...alarm,
                status: "Acknowledged" as const,
                acknowledgedBy: "Current User",
                acknowledgedAt: new Date().toISOString().slice(0, 19).replace("T", " "),
              }
            : alarm
        )
      );

      if (selectedAlarm && alarmIds.includes(selectedAlarm.id)) {
        setIsDetailsModalOpen(false);
        setSelectedAlarm(null);
      }
    } catch (error) {
      console.error("Failed to acknowledge alarm:", error);
      setError("Failed to acknowledge alarm. Please try again.");
    }
  };

  // Handler for single alarm (for modal)
  const handleAcknowledgeSingle = async (alarmId: string) => {
    await handleAcknowledgeMultiple([alarmId]);
  };

  const handleViewDetails = (alarm: Alarm) => {
    setSelectedAlarm(alarm);
    setIsDetailsModalOpen(true);
  };

  const handleRefresh = () => {
    loadAlarms();
  };

  const handleExport = () => {
    console.log("Exporting alarm data...");
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-row items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Historical Alarms</h1>
          <p className="text-muted-foreground">
            View and analyze historical alarm data across all mooring units
          </p>
        </div>
        <div className="flex space-x-2">
          <Button variant="outline" size="sm" onClick={handleRefresh}>
            <RefreshCw className="h-4 w-4 mr-2" />
            Refresh
          </Button>
          <Button variant="outline" size="sm" onClick={handleExport}>
            <Download className="h-4 w-4 mr-2" />
            Export
          </Button>
          <Button variant="outline" size="sm">
            <Settings className="h-4 w-4 mr-2" />
            Configure
          </Button>
        </div>
      </div>

      {/* Backend Status Alert */}
      {isBackendAvailable === false && (
        <Alert className="border-info bg-info/10">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            {typeof window !== "undefined" && window.location.hostname.includes("fly.dev")
              ? "Demo Mode: Run the dashboard locally to connect to your MySQL databases and view real alarm data."
              : "Flask backend not connected. Start the Flask server at http://localhost:5000 to load real data."}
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

      {/* Loading State */}
      {isLoading && (
        <div className="flex items-center justify-center py-8">
          <div className="animate-spin h-8 w-8 border-4 border-primary border-t-transparent rounded-full" />
          <span className="ml-2">Loading alarms...</span>
        </div>
      )}

      {/* Filters */}
      {!isLoading && (
        <AlarmFiltersComponent
          filters={filters}
          onFiltersChange={setFilters}
          totalAlarms={alarms.length}
          filteredAlarms={filteredAlarms.length}
        />
      )}

      {/* Alarm Table */}
      {!isLoading && (
        <AlarmTable
          alarms={filteredAlarms}
          onAcknowledge={handleAcknowledgeMultiple}
          onViewDetails={handleViewDetails}
        />
      )}

      {/* Alarm Details Modal */}
      <AlarmDetailsModal
        alarm={selectedAlarm}
        isOpen={isDetailsModalOpen}
        onClose={() => {
          setIsDetailsModalOpen(false);
          setSelectedAlarm(null);
        }}
        onAcknowledge={handleAcknowledgeSingle}
      />
    </div>
  );
}
