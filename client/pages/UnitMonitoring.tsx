import { useParams } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";
import { Link } from "react-router-dom";
import UnitPerformanceMetrics from "@/components/unit/UnitPerformanceMetrics";
import UnitKPIGraphs from "@/components/unit/UnitKPIGraphs";
import UnitAlarmHistory from "@/components/unit/UnitAlarmHistory";

export default function UnitMonitoring() {
  const { unitId } = useParams();
  const unitName = `MoorUnit ${unitId}`;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-row items-center justify-between">
        <div className="flex items-center space-x-4">
          <Button variant="outline" size="sm" asChild>
            <Link to="/">
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Dashboard
            </Link>
          </Button>
          <div>
            <h1 className="text-3xl font-bold tracking-tight">{unitName}</h1>
            <p className="text-muted-foreground">
              Detailed monitoring and performance analysis for {unitName}
            </p>
          </div>
        </div>
      </div>

      {/* Performance Metrics Section */}
      <UnitPerformanceMetrics unitId={unitId || "1"} timePeriod="7D" />

      {/* KPI Graphs Section */}
      <UnitKPIGraphs unitId={unitId || "1"} />

      {/* Alarms Section */}
      <UnitAlarmHistory unitId={unitId || "1"} />
    </div>
  );
}
