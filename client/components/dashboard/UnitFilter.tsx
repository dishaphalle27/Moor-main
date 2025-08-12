import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { Activity, Layers } from "lucide-react";

export type UnitFilter = "all" | "unit1" | "unit2";

interface UnitFilterProps {
  selected: UnitFilter;
  onChange: (unit: UnitFilter) => void;
}

const unitOptions: { key: UnitFilter; label: string; icon?: React.ReactNode }[] = [
  { key: "all", label: "Both Units", icon: <Layers className="h-3 w-3" /> },
  { key: "unit1", label: "MoorUnit 1", icon: <Activity className="h-3 w-3" /> },
  { key: "unit2", label: "MoorUnit 2", icon: <Activity className="h-3 w-3" /> },
];

export default function UnitFilter({ selected, onChange }: UnitFilterProps) {
  return (
    <div className="flex items-center space-x-1 bg-muted/50 p-1 rounded-lg">
      {unitOptions.map((unit) => (
        <Button
          key={unit.key}
          variant={selected === unit.key ? "default" : "ghost"}
          size="sm"
          onClick={() => onChange(unit.key)}
          className={cn(
            "text-xs h-8 flex items-center space-x-1",
            selected === unit.key && "bg-primary text-primary-foreground"
          )}
        >
          {unit.icon}
          <span>{unit.label}</span>
        </Button>
      ))}
    </div>
  );
}
