import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { AlertTriangle, Clock, CheckCircle, TrendingUp } from "lucide-react";
import { Alarm } from "./AlarmTable";

interface AlarmStatsProps {
  alarms: Alarm[];
}

export default function AlarmStats({ alarms }: AlarmStatsProps) {
  const totalAlarms = alarms.length;
  const activeAlarms = alarms.filter(alarm => alarm.status === "Active").length;
  const acknowledgedAlarms = alarms.filter(alarm => alarm.status === "Acknowledged").length;
  const clearedAlarms = alarms.filter(alarm => alarm.status === "Cleared").length;
  
  const criticalAlarms = alarms.filter(alarm => alarm.severity === 4 && alarm.status === "Active").length;
  const highAlarms = alarms.filter(alarm => alarm.severity === 3 && alarm.status === "Active").length;
  const mediumAlarms = alarms.filter(alarm => alarm.severity === 2 && alarm.status === "Active").length;
  
  const stats = [
    {
      title: "Active Alarms",
      value: activeAlarms,
      icon: AlertTriangle,
      color: "text-destructive",
      bgColor: "bg-destructive/10",
      description: `${criticalAlarms} critical, ${highAlarms} high, ${mediumAlarms} medium`,
    },
    {
      title: "Acknowledged",
      value: acknowledgedAlarms,
      icon: Clock,
      color: "text-warning",
      bgColor: "bg-warning/10",
      description: "Pending resolution",
    },
    {
      title: "Cleared Today",
      value: clearedAlarms,
      icon: CheckCircle,
      color: "text-success",
      bgColor: "bg-success/10",
      description: "Resolved alarms",
    },
    {
      title: "Total Alarms",
      value: totalAlarms,
      icon: TrendingUp,
      color: "text-primary",
      bgColor: "bg-primary/10",
      description: "All time",
    },
  ];

  return (
    <div className="grid gap-4 grid-cols-4">
      {stats.map((stat) => {
        const Icon = stat.icon;
        return (
          <Card key={stat.title} className="border-border">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                {stat.title}
              </CardTitle>
              <div className={`p-2 rounded-full ${stat.bgColor}`}>
                <Icon className={`h-4 w-4 ${stat.color}`} />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stat.value}</div>
              <p className="text-xs text-muted-foreground mt-1">
                {stat.description}
              </p>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
