import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Calendar, Clock, Wrench, AlertTriangle, CheckCircle } from "lucide-react";
import { cn } from "@/lib/utils";

interface MaintenanceTask {
  id: string;
  title: string;
  description: string;
  type: "preventive" | "corrective" | "inspection";
  priority: "high" | "medium" | "low";
  status: "pending" | "in-progress" | "completed" | "overdue";
  scheduledDate: string;
  estimatedDuration: string;
  lastCompleted?: string;
  nextDue?: string;
  progress?: number;
}

interface MaintenanceScheduleProps {
  unitId: string;
}

export default function MaintenanceSchedule({ unitId }: MaintenanceScheduleProps) {
  // Mock maintenance data
  const maintenanceTasks: MaintenanceTask[] = [
    {
      id: "MNT001",
      title: "Hydraulic System Inspection",
      description: "Comprehensive inspection of hydraulic pumps, valves, and connections",
      type: "inspection",
      priority: "high",
      status: "pending",
      scheduledDate: "2025-02-01",
      estimatedDuration: "4 hours",
      lastCompleted: "2024-12-01",
      nextDue: "2025-02-01",
    },
    {
      id: "MNT002",
      title: "Vacuum System Maintenance",
      description: "Replace vacuum pump filters and check seal integrity",
      type: "preventive",
      priority: "medium",
      status: "in-progress",
      scheduledDate: "2025-01-31",
      estimatedDuration: "2 hours",
      progress: 65,
    },
    {
      id: "MNT003",
      title: "Arm Assembly Lubrication",
      description: "Apply lubrication to all moving parts and joints",
      type: "preventive",
      priority: "medium",
      status: "completed",
      scheduledDate: "2025-01-29",
      estimatedDuration: "1 hour",
      lastCompleted: "2025-01-29",
      nextDue: "2025-04-29",
    },
    {
      id: "MNT004",
      title: "Emergency Stop System Test",
      description: "Test all emergency stop mechanisms and safety systems",
      type: "inspection",
      priority: "high",
      status: "overdue",
      scheduledDate: "2025-01-25",
      estimatedDuration: "30 minutes",
      lastCompleted: "2024-10-25",
    },
    {
      id: "MNT005",
      title: "Control System Software Update",
      description: "Update control system firmware and calibrate sensors",
      type: "corrective",
      priority: "low",
      status: "pending",
      scheduledDate: "2025-02-05",
      estimatedDuration: "3 hours",
    },
  ];

  const getStatusColor = (status: MaintenanceTask["status"]) => {
    switch (status) {
      case "pending":
        return "bg-muted text-muted-foreground";
      case "in-progress":
        return "bg-info text-info-foreground";
      case "completed":
        return "bg-success text-success-foreground";
      case "overdue":
        return "bg-destructive text-destructive-foreground";
      default:
        return "bg-muted text-muted-foreground";
    }
  };

  const getPriorityColor = (priority: MaintenanceTask["priority"]) => {
    switch (priority) {
      case "high":
        return "border-l-destructive";
      case "medium":
        return "border-l-warning";
      case "low":
        return "border-l-info";
      default:
        return "border-l-muted";
    }
  };

  const getTypeIcon = (type: MaintenanceTask["type"]) => {
    switch (type) {
      case "preventive":
        return <Clock className="h-4 w-4" />;
      case "corrective":
        return <Wrench className="h-4 w-4" />;
      case "inspection":
        return <CheckCircle className="h-4 w-4" />;
      default:
        return <Clock className="h-4 w-4" />;
    }
  };

  const getStatusIcon = (status: MaintenanceTask["status"]) => {
    switch (status) {
      case "completed":
        return <CheckCircle className="h-4 w-4 text-success" />;
      case "overdue":
        return <AlertTriangle className="h-4 w-4 text-destructive" />;
      default:
        return null;
    }
  };

  const pendingTasks = maintenanceTasks.filter(task => task.status === "pending" || task.status === "overdue");
  const inProgressTasks = maintenanceTasks.filter(task => task.status === "in-progress");
  const completedTasks = maintenanceTasks.filter(task => task.status === "completed");

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold">Maintenance Schedule</h3>
        <Button variant="outline" size="sm">
          <Calendar className="h-4 w-4 mr-2" />
          Schedule New
        </Button>
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-4 gap-4">
        <Card className="border-border">
          <CardContent className="p-4">
            <div className="flex items-center space-x-2">
              <AlertTriangle className="h-4 w-4 text-destructive" />
              <div>
                <div className="text-sm font-medium">Overdue</div>
                <div className="text-lg font-bold text-destructive">
                  {maintenanceTasks.filter(t => t.status === "overdue").length}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-border">
          <CardContent className="p-4">
            <div className="flex items-center space-x-2">
              <Clock className="h-4 w-4 text-warning" />
              <div>
                <div className="text-sm font-medium">Pending</div>
                <div className="text-lg font-bold text-warning">
                  {pendingTasks.length}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-border">
          <CardContent className="p-4">
            <div className="flex items-center space-x-2">
              <Wrench className="h-4 w-4 text-info" />
              <div>
                <div className="text-sm font-medium">In Progress</div>
                <div className="text-lg font-bold text-info">
                  {inProgressTasks.length}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-border">
          <CardContent className="p-4">
            <div className="flex items-center space-x-2">
              <CheckCircle className="h-4 w-4 text-success" />
              <div>
                <div className="text-sm font-medium">Completed</div>
                <div className="text-lg font-bold text-success">
                  {completedTasks.length}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Maintenance Tasks */}
      <Card className="border-border">
        <CardHeader>
          <CardTitle className="text-base">Upcoming & Active Tasks</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {maintenanceTasks.map((task) => (
            <div
              key={task.id}
              className={cn(
                "p-4 border-l-4 bg-card rounded-lg border border-border",
                getPriorityColor(task.priority)
              )}
            >
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center space-x-3 mb-2">
                    <span className="font-mono text-sm font-medium">{task.id}</span>
                    <div className="flex items-center space-x-1">
                      {getTypeIcon(task.type)}
                      <span className="text-xs text-muted-foreground capitalize">
                        {task.type}
                      </span>
                    </div>
                    <Badge className={cn("text-xs", getStatusColor(task.status))}>
                      {task.status.replace("-", " ")}
                    </Badge>
                  </div>

                  <h4 className="font-medium mb-1">{task.title}</h4>
                  <p className="text-sm text-muted-foreground mb-3">{task.description}</p>

                  <div className="grid grid-cols-3 gap-4 text-xs">
                    <div>
                      <span className="text-muted-foreground">Scheduled: </span>
                      <span className="font-medium">{task.scheduledDate}</span>
                    </div>
                    <div>
                      <span className="text-muted-foreground">Duration: </span>
                      <span className="font-medium">{task.estimatedDuration}</span>
                    </div>
                    {task.lastCompleted && (
                      <div>
                        <span className="text-muted-foreground">Last: </span>
                        <span className="font-medium">{task.lastCompleted}</span>
                      </div>
                    )}
                  </div>

                  {task.progress !== undefined && (
                    <div className="mt-3">
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-xs text-muted-foreground">Progress</span>
                        <span className="text-xs font-medium">{task.progress}%</span>
                      </div>
                      <Progress value={task.progress} className="h-2" />
                    </div>
                  )}
                </div>

                <div className="flex items-center space-x-2 ml-4">
                  {getStatusIcon(task.status)}
                  <Button variant="outline" size="sm">
                    View Details
                  </Button>
                </div>
              </div>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
