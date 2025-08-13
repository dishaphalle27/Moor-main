import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Activity, AlertTriangle, CheckCircle, XCircle, Anchor, Navigation, Square, AlertCircle } from "lucide-react";

interface UnitStatusProps {
  unitName: string;
  status: "functional" | "offline";
  lastUpdate: string;
  currentState: string; // moored, mooring, parking, etc.
}

const statusConfig = {
  functional: {
    icon: CheckCircle,
    color: "text-success",
    bgColor: "bg-success/10",
    label: "Functional",
    badgeVariant: "default" as const,
  },
  offline: {
    icon: XCircle,
    color: "text-muted-foreground",
    bgColor: "bg-muted/20",
    label: "Offline",
    badgeVariant: "outline" as const,
  },
};

const operationalStateConfig = {
  initialise: {
    icon: Activity,
    color: "text-yellow-600",
    label: "Initialise",
    badgeVariant: "secondary" as const,
  },
  idle: {
    icon: Square,
    color: "text-gray-600",
    label: "Idle",
    badgeVariant: "outline" as const,
  },
  arming: {
    icon: AlertTriangle,
    color: "text-orange-600",
    label: "Arming",
    badgeVariant: "secondary" as const,
  },
  "ready to moor": {
    icon: CheckCircle,
    color: "text-green-600",
    label: "Ready to Moor",
    badgeVariant: "default" as const,
  },
  mooring: {
    icon: Navigation,
    color: "text-blue-600",
    label: "Mooring",
    badgeVariant: "default" as const,
  },
  moored: {
    icon: Anchor,
    color: "text-blue-800",
    label: "Moored",
    badgeVariant: "default" as const,
  },
  detaching: {
    icon: Navigation,
    color: "text-orange-600",
    label: "Detaching",
    badgeVariant: "secondary" as const,
  },
  stepping: {
    icon: Activity,
    color: "text-purple-600",
    label: "Stepping",
    badgeVariant: "secondary" as const,
  },
  wraping: {
    icon: Activity,
    color: "text-purple-600",
    label: "Wraping",
    badgeVariant: "secondary" as const,
  },
  parking: {
    icon: Square,
    color: "text-green-600",
    label: "Parking",
    badgeVariant: "outline" as const,
  },
  parked: {
    icon: Square,
    color: "text-green-800",
    label: "Parked",
    badgeVariant: "outline" as const,
  },
  unknown: {
    icon: AlertCircle,
    color: "text-gray-600",
    label: "Unknown",
    badgeVariant: "outline" as const,
  },
};


export default function UnitStatus({ unitName, status, lastUpdate, currentState }: UnitStatusProps) {
  const config = statusConfig[status];
  const Icon = config.icon;

  // Get operational state configuration
  const stateKey = currentState.toLowerCase() as keyof typeof operationalStateConfig;
  const stateConfig = operationalStateConfig[stateKey] || operationalStateConfig.unknown;
  const StateIcon = stateConfig.icon;

  return (
    <Card className="border-border">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg">{unitName}</CardTitle>
          <div className={`p-2 rounded-full ${config.bgColor}`}>
            <Icon className={`h-4 w-4 ${config.color}`} />
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-sm text-muted-foreground">Status</span>
          <Badge variant={config.badgeVariant}>{config.label}</Badge>
        </div>

        <div className="flex items-center justify-between">
          <span className="text-sm text-muted-foreground">Real-time State</span>
          <div className="flex items-center space-x-2">
            <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse" title="Live data" />
            <StateIcon className={`h-3 w-3 ${stateConfig.color}`} />
            <Badge variant={stateConfig.badgeVariant} className="text-xs">
              {stateConfig.label}
            </Badge>
          </div>
        </div>

        <div className="flex items-center justify-between">
          <span className="text-sm text-muted-foreground">Last Update</span>
          <span className="text-sm">{lastUpdate}</span>
        </div>
      </CardContent>
    </Card>
  );
}
