import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { CheckCircle, Clock, AlertTriangle, User, Calendar } from "lucide-react";
import { Alarm } from "./AlarmTable";
import { cn } from "@/lib/utils";

interface AlarmDetailsModalProps {
  alarm: Alarm | null;
  isOpen: boolean;
  onClose: () => void;
  onAcknowledge: (alarmId: string) => void;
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

export default function AlarmDetailsModal({ 
  alarm, 
  isOpen, 
  onClose, 
  onAcknowledge 
}: AlarmDetailsModalProps) {
  if (!alarm) return null;

  const mockAdditionalDetails = {
    location: "Mooring Station A",
    equipment: "Hydraulic Arm Assembly",
    errorCode: "ERR_ARM_001",
    possibleCauses: [
      "Hydraulic pressure insufficient",
      "Mechanical obstruction detected",
      "Sensor malfunction",
    ],
    recommendedActions: [
      "Check hydraulic fluid levels",
      "Inspect arm mechanism for obstructions",
      "Verify sensor connections",
      "Contact maintenance team if issue persists",
    ],
    relatedAlarms: ["ALM003", "ALM007"],
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center space-x-3">
            <AlertTriangle className="h-5 w-5 text-destructive" />
            <span>Alarm Details - {alarm.id}</span>
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          {/* Basic Information */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-3">
              <div>
                <label className="text-sm font-medium text-muted-foreground">Unit</label>
                <p className="text-sm">{alarm.unit}</p>
              </div>
              <div>
                <label className="text-sm font-medium text-muted-foreground">Type</label>
                <p className="text-sm font-medium">{alarm.type}</p>
              </div>
              <div>
                <label className="text-sm font-medium text-muted-foreground">Severity</label>
                <div className="mt-1">
                  <Badge className={cn("text-xs font-medium", getSeverityColor(alarm.severity))}>
                    {getSeverityLabel(alarm.severity)}
                  </Badge>
                </div>
              </div>
            </div>

            <div className="space-y-3">
              <div>
                <label className="text-sm font-medium text-muted-foreground">Status</label>
                <p className={cn("text-sm font-medium", 
                  alarm.status === "Active" ? "text-destructive" :
                  alarm.status === "Acknowledged" ? "text-warning" : "text-success"
                )}>
                  {alarm.status}
                </p>
              </div>
              <div>
                <label className="text-sm font-medium text-muted-foreground">Timestamp</label>
                <p className="text-sm font-mono">{alarm.timestamp}</p>
              </div>
              <div>
                <label className="text-sm font-medium text-muted-foreground">Duration</label>
                <p className="text-sm">{alarm.duration}</p>
              </div>
            </div>
          </div>

          <Separator />

          {/* Description */}
          <div>
            <label className="text-sm font-medium text-muted-foreground">Description</label>
            <p className="text-sm mt-1">{alarm.description || "No detailed description available."}</p>
          </div>

          {/* Additional Details */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-sm font-medium text-muted-foreground">Location</label>
              <p className="text-sm mt-1">{mockAdditionalDetails.location}</p>
            </div>
            <div>
              <label className="text-sm font-medium text-muted-foreground">Equipment</label>
              <p className="text-sm mt-1">{mockAdditionalDetails.equipment}</p>
            </div>
          </div>

          <div>
            <label className="text-sm font-medium text-muted-foreground">Error Code</label>
            <p className="text-sm font-mono mt-1">{mockAdditionalDetails.errorCode}</p>
          </div>

          <Separator />

          {/* Possible Causes */}
          <div>
            <label className="text-sm font-medium text-muted-foreground">Possible Causes</label>
            <ul className="text-sm mt-2 space-y-1">
              {mockAdditionalDetails.possibleCauses.map((cause, index) => (
                <li key={index} className="flex items-start space-x-2">
                  <span className="text-muted-foreground">•</span>
                  <span>{cause}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Recommended Actions */}
          <div>
            <label className="text-sm font-medium text-muted-foreground">Recommended Actions</label>
            <ul className="text-sm mt-2 space-y-1">
              {mockAdditionalDetails.recommendedActions.map((action, index) => (
                <li key={index} className="flex items-start space-x-2">
                  <span className="text-primary">•</span>
                  <span>{action}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Acknowledgment Info */}
          {alarm.acknowledgedBy && (
            <>
              <Separator />
              <div className="bg-muted/50 p-4 rounded-lg">
                <div className="flex items-center space-x-2 mb-2">
                  <User className="h-4 w-4 text-muted-foreground" />
                  <span className="text-sm font-medium">Acknowledged by {alarm.acknowledgedBy}</span>
                </div>
                <div className="flex items-center space-x-2">
                  <Calendar className="h-4 w-4 text-muted-foreground" />
                  <span className="text-sm text-muted-foreground">{alarm.acknowledgedAt}</span>
                </div>
              </div>
            </>
          )}

          {/* Actions */}
          <div className="flex justify-end space-x-3 pt-4">
            <Button variant="outline" onClick={onClose}>
              Close
            </Button>
            {alarm.status === "Active" && (
              <Button onClick={() => onAcknowledge(alarm.id)}>
                <CheckCircle className="h-4 w-4 mr-2" />
                Acknowledge
              </Button>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
