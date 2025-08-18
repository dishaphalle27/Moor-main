import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { cn } from "@/lib/utils";
import { CheckCircle, Eye, Clock, AlertTriangle } from "lucide-react";

export interface Alarm {
  id: string;
  unit: string;
  type: string;
  description: string;
  severity: 0 | 1 | 2 | 3 | 4; // 0-diagnostic, 1-low, 2-medium, 3-high, 4-critical
  timestamp: string;
  duration: string;
  status: "Active" | "Acknowledged" | "Cleared";
  acknowledgedBy?: string;
  acknowledgedAt?: string;
}

interface AlarmTableProps {
  alarms: Alarm[];
  onAcknowledge: (alarmIds: string[]) => void;
  onViewDetails: (alarm: Alarm) => void;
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

export default function AlarmTable({ alarms, onAcknowledge, onViewDetails }: AlarmTableProps) {
  const [selectedAlarms, setSelectedAlarms] = useState<string[]>([]);

  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      setSelectedAlarms(alarms.filter(alarm => alarm.status === "Active").map(alarm => alarm.id));
    } else {
      setSelectedAlarms([]);
    }
  };

  const handleSelectAlarm = (alarmId: string, checked: boolean) => {
    if (checked) {
      setSelectedAlarms([...selectedAlarms, alarmId]);
    } else {
      setSelectedAlarms(selectedAlarms.filter(id => id !== alarmId));
    }
  };

  const handleBulkAcknowledge = () => {
    if (selectedAlarms.length > 0) {
      onAcknowledge(selectedAlarms);
      setSelectedAlarms([]);
    }
  };

  const activeAlarms = alarms.filter(alarm => alarm.status === "Active");
  const allActiveSelected = activeAlarms.length > 0 && activeAlarms.every(alarm => selectedAlarms.includes(alarm.id));

  return (
    <Card className="border-border">
      <CardContent className="p-0">
        {/* Bulk Actions */}
        {selectedAlarms.length > 0 && (
          <div className="p-4 bg-muted/50 border-b border-border">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium">
                {selectedAlarms.length} alarm{selectedAlarms.length !== 1 ? "s" : ""} selected
              </span>
              <Button size="sm" onClick={handleBulkAcknowledge}>
                <CheckCircle className="h-4 w-4 mr-2" />
                Acknowledge Selected
              </Button>
            </div>
          </div>
        )}

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-border bg-muted/50">
                <th className="text-left py-3 px-4 w-12">
                  <Checkbox
                    checked={allActiveSelected}
                    onCheckedChange={handleSelectAll}
                    disabled={activeAlarms.length === 0}
                  />
                </th>
                <th className="text-left py-3 px-4 font-medium text-sm">Alert ID</th>
                <th className="text-left py-3 px-4 font-medium text-sm">Unit</th>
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
                  key={`alarm-${index}-${alarm.id}-${alarm.timestamp || Date.now()}`}
                  className={cn(
                    "border-b border-border hover:bg-muted/30 transition-colors",
                    index === alarms.length - 1 && "border-b-0",
                    selectedAlarms.includes(alarm.id) && "bg-primary/5"
                  )}
                >
                  <td className="py-3 px-4">
                    <Checkbox
                      checked={selectedAlarms.includes(alarm.id)}
                      onCheckedChange={(checked) => handleSelectAlarm(alarm.id, checked as boolean)}
                      disabled={alarm.status !== "Active"}
                    />
                  </td>
                  <td className="py-3 px-4 text-sm font-mono font-medium">{alarm.id}</td>
                  <td className="py-3 px-4 text-sm">{alarm.unit}</td>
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
                          onClick={() => onAcknowledge([alarm.id])}
                        >
                          <CheckCircle className="h-3 w-3 mr-1" />
                          Acknowledge
                        </Button>
                      )}
                      <Button
                        variant="outline"
                        size="sm"
                        className="text-xs h-7"
                        onClick={() => onViewDetails(alarm)}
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

        {alarms.length === 0 && (
          <div className="text-center py-12">
            <AlertTriangle className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
            <h3 className="text-lg font-semibold mb-2">No Alarms Found</h3>
            <p className="text-muted-foreground">
              No alarms match your current filters.
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
