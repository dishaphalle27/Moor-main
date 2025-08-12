import { Button } from "@/components/ui/button";
import { Calendar, CalendarDays } from "lucide-react";
import { cn } from "@/lib/utils";

export type TimePeriod = "1D" | "7D" | "30D" | "1Y";

interface TimePeriodFilterProps {
  selected: TimePeriod;
  onChange: (period: TimePeriod) => void;
}

const periods: { key: TimePeriod; label: string; icon?: React.ReactNode }[] = [
  { key: "1D", label: "Today" },
  { key: "7D", label: "7 Days" },
  { key: "30D", label: "30 Days" },
  { key: "1Y", label: "1 Year" },
];

export default function TimePeriodFilter({ selected, onChange }: TimePeriodFilterProps) {
  return (
    <div className="flex items-center space-x-1 bg-muted/50 p-1 rounded-lg">
      <CalendarDays className="h-4 w-4 text-muted-foreground ml-2" />
      {periods.map((period) => (
        <Button
          key={period.key}
          variant={selected === period.key ? "default" : "ghost"}
          size="sm"
          onClick={() => onChange(period.key)}
          className={cn(
            "text-xs h-8",
            selected === period.key && "bg-primary text-primary-foreground"
          )}
        >
          {period.label}
        </Button>
      ))}
    </div>
  );
}
