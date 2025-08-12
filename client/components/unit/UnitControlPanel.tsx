import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { 
  Power, 
  Play, 
  Pause, 
  Square, 
  RotateCcw, 
  Settings, 
  AlertTriangle,
  CheckCircle,
  Clock,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface UnitControlPanelProps {
  unitId: string;
}

type UnitState = "idle" | "arming" | "mooring" | "moored" | "detaching" | "parking" | "maintenance" | "error";

const stateConfig = {
  idle: { label: "Idle", color: "bg-muted text-muted-foreground", icon: Clock },
  arming: { label: "Arming", color: "bg-warning text-warning-foreground", icon: Settings },
  mooring: { label: "Mooring", color: "bg-info text-info-foreground", icon: Play },
  moored: { label: "Moored", color: "bg-success text-success-foreground", icon: CheckCircle },
  detaching: { label: "Detaching", color: "bg-warning text-warning-foreground", icon: RotateCcw },
  parking: { label: "Parking", color: "bg-info text-info-foreground", icon: Square },
  maintenance: { label: "Maintenance", color: "bg-secondary text-secondary-foreground", icon: Settings },
  error: { label: "Error", color: "bg-destructive text-destructive-foreground", icon: AlertTriangle },
};

export default function UnitControlPanel({ unitId }: UnitControlPanelProps) {
  const [currentState, setCurrentState] = useState<UnitState>("idle");
  const [isOperating, setIsOperating] = useState(false);

  // Mock system status
  const systemStatus = {
    hydraulicPressure: { value: 245, unit: "bar", status: "normal", target: 250 },
    vacuumPressure: { value: -0.85, unit: "bar", status: "normal", target: -0.9 },
    oilTemperature: { value: 42, unit: "°C", status: "normal", target: 45 },
    batteryLevel: { value: 87, unit: "%", status: "normal", target: 80 },
  };

  const handleStateChange = async (newState: UnitState) => {
    setIsOperating(true);
    // Simulate operation delay
    setTimeout(() => {
      setCurrentState(newState);
      setIsOperating(false);
    }, 2000);
  };

  const getCurrentStateConfig = () => stateConfig[currentState];

  const canTransitionTo = (targetState: UnitState): boolean => {
    const transitions: Record<UnitState, UnitState[]> = {
      idle: ["arming", "maintenance"],
      arming: ["mooring", "idle"],
      mooring: ["moored", "idle"],
      moored: ["detaching"],
      detaching: ["parking", "idle"],
      parking: ["idle"],
      maintenance: ["idle"],
      error: ["idle", "maintenance"],
    };
    return transitions[currentState]?.includes(targetState) || false;
  };

  const StateIcon = getCurrentStateConfig().icon;

  return (
    <div className="space-y-4">
      <h3 className="text-lg font-semibold">Control Panel</h3>
      
      <div className="grid gap-4 grid-cols-2">
        {/* Current Status */}
        <Card className="border-border">
          <CardHeader>
            <CardTitle className="text-base">Current Status</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">State</span>
              <Badge className={cn("flex items-center space-x-1", getCurrentStateConfig().color)}>
                <StateIcon className="h-3 w-3" />
                <span>{getCurrentStateConfig().label}</span>
              </Badge>
            </div>
            
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">Unit ID</span>
              <span className="text-sm font-mono">MoorUnit {unitId}</span>
            </div>
            
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">Last Update</span>
              <span className="text-sm">2 minutes ago</span>
            </div>
          </CardContent>
        </Card>

        {/* System Parameters */}
        <Card className="border-border">
          <CardHeader>
            <CardTitle className="text-base">System Parameters</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {Object.entries(systemStatus).map(([key, param]) => (
              <div key={key} className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground capitalize">
                  {key.replace(/([A-Z])/g, ' $1').trim()}
                </span>
                <div className="flex items-center space-x-2">
                  <span className="text-sm font-medium">
                    {param.value}{param.unit}
                  </span>
                  <div className={cn(
                    "w-2 h-2 rounded-full",
                    param.status === "normal" ? "bg-success" : "bg-warning"
                  )} />
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      {/* Control Actions */}
      <Card className="border-border">
        <CardHeader>
          <CardTitle className="text-base">Operations</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid gap-3 grid-cols-3">
            {/* Arm */}
            <Button
              variant={canTransitionTo("arming") ? "default" : "secondary"}
              disabled={!canTransitionTo("arming") || isOperating}
              onClick={() => handleStateChange("arming")}
              className="w-full"
            >
              <Settings className="h-4 w-4 mr-2" />
              Arm Unit
            </Button>

            {/* Start Mooring */}
            <Button
              variant={canTransitionTo("mooring") ? "default" : "secondary"}
              disabled={!canTransitionTo("mooring") || isOperating}
              onClick={() => handleStateChange("mooring")}
              className="w-full"
            >
              <Play className="h-4 w-4 mr-2" />
              Start Mooring
            </Button>

            {/* Detach */}
            <Button
              variant={canTransitionTo("detaching") ? "default" : "secondary"}
              disabled={!canTransitionTo("detaching") || isOperating}
              onClick={() => handleStateChange("detaching")}
              className="w-full"
            >
              <RotateCcw className="h-4 w-4 mr-2" />
              Detach
            </Button>

            {/* Park */}
            <Button
              variant={canTransitionTo("parking") ? "default" : "secondary"}
              disabled={!canTransitionTo("parking") || isOperating}
              onClick={() => handleStateChange("parking")}
              className="w-full"
            >
              <Square className="h-4 w-4 mr-2" />
              Park Unit
            </Button>

            {/* Emergency Stop */}
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button variant="destructive" className="w-full">
                  <AlertTriangle className="h-4 w-4 mr-2" />
                  Emergency Stop
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Emergency Stop</AlertDialogTitle>
                  <AlertDialogDescription>
                    This will immediately halt all operations for MoorUnit {unitId}. 
                    This action should only be used in emergency situations.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction 
                    onClick={() => handleStateChange("idle")}
                    className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                  >
                    Emergency Stop
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>

            {/* Maintenance Mode */}
            <Button
              variant="outline"
              onClick={() => handleStateChange("maintenance")}
              disabled={isOperating}
              className="w-full"
            >
              <Settings className="h-4 w-4 mr-2" />
              Maintenance
            </Button>
          </div>

          {isOperating && (
            <div className="mt-4 p-3 bg-muted/50 rounded-lg">
              <div className="flex items-center space-x-2">
                <div className="animate-spin h-4 w-4 border-2 border-primary border-t-transparent rounded-full" />
                <span className="text-sm">Operation in progress...</span>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
