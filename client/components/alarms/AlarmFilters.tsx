import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Search, Filter, X } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";

export interface AlarmFilters {
  search: string;
  severity: string;
  unit: string;
  status: string;
  dateRange: string;
}

interface AlarmFiltersProps {
  filters: AlarmFilters;
  onFiltersChange: (filters: AlarmFilters) => void;
  totalAlarms: number;
  filteredAlarms: number;
}

export default function AlarmFiltersComponent({ 
  filters, 
  onFiltersChange, 
  totalAlarms, 
  filteredAlarms 
}: AlarmFiltersProps) {
  const updateFilter = (key: keyof AlarmFilters, value: string) => {
    onFiltersChange({ ...filters, [key]: value });
  };

  const clearFilters = () => {
    onFiltersChange({
      search: "",
      severity: "all",
      unit: "all",
      status: "all",
      dateRange: "all",
    });
  };

  const activeFiltersCount = Object.entries(filters).filter(
    ([key, value]) => key !== "search" && value !== "all" && value !== ""
  ).length + (filters.search ? 1 : 0);

  return (
    <Card className="border-border">
      <CardContent className="p-4">
        <div className="space-y-4">
          {/* Search and Results Summary */}
          <div className="flex flex-row items-center justify-between">
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search alarms by ID, type, or description..."
                value={filters.search}
                onChange={(e) => updateFilter("search", e.target.value)}
                className="pl-10"
              />
            </div>
            <div className="flex items-center space-x-2 text-sm text-muted-foreground">
              <span>
                Showing {filteredAlarms} of {totalAlarms} alarms
              </span>
              {activeFiltersCount > 0 && (
                <Badge variant="secondary" className="ml-2">
                  {activeFiltersCount} filter{activeFiltersCount !== 1 ? "s" : ""} active
                </Badge>
              )}
            </div>
          </div>

          {/* Filter Controls */}
          <div className="grid grid-cols-4 gap-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Severity</label>
              <Select value={filters.severity} onValueChange={(value) => updateFilter("severity", value)}>
                <SelectTrigger>
                  <SelectValue placeholder="All severities" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Severities</SelectItem>
                  <SelectItem value="4">4-Critical</SelectItem>
                  <SelectItem value="3">3-High</SelectItem>
                  <SelectItem value="2">2-Medium</SelectItem>
                  <SelectItem value="1">1-Low</SelectItem>
                  <SelectItem value="0">0-Diagnostic</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">Unit</label>
              <Select value={filters.unit} onValueChange={(value) => updateFilter("unit", value)}>
                <SelectTrigger>
                  <SelectValue placeholder="All units" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Units</SelectItem>
                  <SelectItem value="alpha">Alpha (MoorUnit 1)</SelectItem>
                  <SelectItem value="beta">Beta (MoorUnit 2)</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">Status</label>
              <Select value={filters.status} onValueChange={(value) => updateFilter("status", value)}>
                <SelectTrigger>
                  <SelectValue placeholder="All statuses" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Statuses</SelectItem>
                  <SelectItem value="active">Active</SelectItem>
                  <SelectItem value="acknowledged">Acknowledged</SelectItem>
                  <SelectItem value="cleared">Cleared</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">Time Range</label>
              <Select value={filters.dateRange} onValueChange={(value) => updateFilter("dateRange", value)}>
                <SelectTrigger>
                  <SelectValue placeholder="All time" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Time</SelectItem>
                  <SelectItem value="today">Today</SelectItem>
                  <SelectItem value="week">Last 7 Days</SelectItem>
                  <SelectItem value="month">Last 30 Days</SelectItem>
                  <SelectItem value="quarter">Last 3 Months</SelectItem>
                  <SelectItem value="year">Last Year</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Clear Filters */}
          {activeFiltersCount > 0 && (
            <div className="flex justify-end">
              <Button variant="outline" size="sm" onClick={clearFilters}>
                <X className="h-4 w-4 mr-2" />
                Clear Filters
              </Button>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
