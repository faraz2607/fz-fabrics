"use client";

import { useState, useEffect, useCallback } from "react";
import { useCurrentUser } from "@/lib/useCurrentUser";
import Dropdown from "@/app/components/Dropdown";
import CustomDateRangePicker from "@/app/components/CustomDateRangePicker";
import ThreadChart from "./components/ThreadChart";
import EmployeeEarningsBarChart from "./components/EmployeeEarningsBarChart";
import FabricCountBarChart from "./components/FabricCountBarChart";
import FabricWeeklyCountLineChart from "./components/FabricWeeklyCountLineChart";
import { DEFAULT_THREAD_TYPES, DATE_RANGE_OPTIONS } from "./constants";
import TableSkeleton from "@/app/components/TableSkeleton";

interface Thread {
  id: string;
  type: string;
  color: string;
  cost: number;
  date: string;
}

interface EmployeeEarning {
  employeeId: string;
  employeeName: string;
  earning: number;
  count: number;
}

interface EmployeeOption {
  id: string;
  name: string;
}

export default function DashboardPage() {
  const { user, loading } = useCurrentUser();
  const [threads, setThreads] = useState<Thread[]>([]);
  const [earnings, setEarnings] = useState<EmployeeEarning[]>([]);
  const [earningsLoading, setEarningsLoading] = useState(false);

  interface FabricCount { type: string; count: number; }
  const [fabricCounts, setFabricCounts] = useState<FabricCount[]>([]);
  const [fabricCountsLoading, setFabricCountsLoading] = useState(false);
  const [weeklyFabricCounts, setWeeklyFabricCounts] = useState<{ week: string; count: number }[]>([]);
  const [weeklyFabricCountsLoading, setWeeklyFabricCountsLoading] = useState(false);
  const [weeklyRange, setWeeklyRange] = useState("3months");
  const [weeklyCustomRange, setWeeklyCustomRange] = useState({ startDate: "", endDate: "" });
  const [showWeeklyCustomPicker, setShowWeeklyCustomPicker] = useState(false);
  const [employeesList, setEmployeesList] = useState<EmployeeOption[]>([]);
  const [fabricCountsEmployeeId, setFabricCountsEmployeeId] = useState<string>("all");

  const [isLoadingThreads, setIsLoadingThreads] = useState(true);
  const [filterType, setFilterType] = useState<string>("all");
  const [dateRange, setDateRange] = useState<string>("last-month");
  const [customDateRange, setCustomDateRange] = useState({
    startDate: "",
    endDate: "",
  });
  const [showCustomDatePicker, setShowCustomDatePicker] = useState(false);

  const getCurrentWeekRange = () => {
    const today = new Date();
    const dayOfWeek = today.getDay();
    const monday = new Date(today);
    monday.setDate(today.getDate() - ((dayOfWeek + 6) % 7));
    return {
      start: monday.toISOString().slice(0, 10) + 'T00:00:00.000Z',
      end: today.toISOString().slice(0, 10) + 'T23:59:59.999Z',
    };
  };
  const currentWeek = getCurrentWeekRange();

  const [earningsStart, setEarningsStart] = useState<string>(currentWeek.start);
  const [earningsEnd, setEarningsEnd] = useState<string>(currentWeek.end);

  const [fabricCountsStart, setFabricCountsStart] = useState<string>(currentWeek.start);
  const [fabricCountsEnd, setFabricCountsEnd] = useState<string>(currentWeek.end);
  const [sharedStatsRange, setSharedStatsRange] = useState("current");
  const [sharedStatsCustomRange, setSharedStatsCustomRange] = useState({ startDate: "", endDate: "" });
  const [showSharedStatsPicker, setShowSharedStatsPicker] = useState(false);

  const getWeeklyStartDate = (range: string) => {
    const today = new Date();
    const start = new Date(today);
    if (range === "3months") start.setMonth(start.getMonth() - 3);
    else if (range === "6months") start.setMonth(start.getMonth() - 6);
    else if (range === "1year") start.setFullYear(start.getFullYear() - 1);
    else if (range === "5years") start.setFullYear(start.getFullYear() - 5);
    return start.toISOString().slice(0, 10) + "T00:00:00.000Z";
  };
  const [weeklyStart, setWeeklyStart] = useState<string>(() => getWeeklyStartDate("3months"));
  const [weeklyEnd, setWeeklyEnd] = useState<string>(() => new Date().toISOString().slice(0, 10) + "T23:59:59.999Z");

  useEffect(() => {
    if (!weeklyStart || !weeklyEnd) return;
    const fetchWeeklyCounts = async () => {
      setWeeklyFabricCountsLoading(true);
      try {
        const res = await fetch(`/api/fabric-weekly-counts?start=${weeklyStart}&end=${weeklyEnd}`);
        if (res.ok) setWeeklyFabricCounts(await res.json());
        else setWeeklyFabricCounts([]);
      } catch { setWeeklyFabricCounts([]); }
      finally { setWeeklyFabricCountsLoading(false); }
    };
    fetchWeeklyCounts();
  }, [weeklyStart, weeklyEnd]);

  const handleWeeklyRange = (range: string, start?: string, end?: string) => {
    setWeeklyRange(range);
    if (range === "custom" && start && end) {
      setWeeklyStart(start + "T00:00:00.000Z");
      setWeeklyEnd(end + "T23:59:59.999Z");
      setShowWeeklyCustomPicker(false);
    } else if (range === "custom") setShowWeeklyCustomPicker(true);
    else {
      setWeeklyStart(getWeeklyStartDate(range));
      setWeeklyEnd(new Date().toISOString().slice(0, 10) + "T23:59:59.999Z");
      setShowWeeklyCustomPicker(false);
    }
  };

  const fetchEarnings = async (start: string, end: string) => {
    setEarningsLoading(true);
    try {
      const res = await fetch(`/api/employee-earnings?start=${start}&end=${end}`);
      if (res.ok) setEarnings(await res.json());
    } catch { setEarnings([]); } finally { setEarningsLoading(false); }
  };

  const fetchFabricCounts = useCallback(async (start: string, end: string) => {
    setFabricCountsLoading(true);
    try {
      let url = `/api/fabric-counts?start=${start}&end=${end}`;
      if (fabricCountsEmployeeId && fabricCountsEmployeeId !== "all") {
        url += `&employeeId=${fabricCountsEmployeeId}`;
      }
      const res = await fetch(url);
      if (res.ok) setFabricCounts(await res.json());
    } catch { setFabricCounts([]); } finally { setFabricCountsLoading(false); }
  }, [fabricCountsEmployeeId]);

  const handleFabricCountsFilter = (type: string, start?: string, end?: string) => {
    const today = new Date();
    if (type === "current") {
      const dayOfWeek = today.getDay();
      const monday = new Date(today);
      monday.setDate(today.getDate() - ((dayOfWeek + 6) % 7));
      setFabricCountsStart(monday.toISOString().slice(0, 10) + 'T00:00:00.000Z');
      setFabricCountsEnd(today.toISOString().slice(0, 10) + 'T23:59:59.999Z');
    } else if (type === "last") {
      const dayOfWeek = today.getDay();
      const lastMonday = new Date(today);
      lastMonday.setDate(today.getDate() - ((dayOfWeek + 6) % 7) - 7);
      const lastSunday = new Date(lastMonday);
      lastSunday.setDate(lastMonday.getDate() + 6);
      setFabricCountsStart(lastMonday.toISOString().slice(0, 10) + 'T00:00:00.000Z');
      setFabricCountsEnd(lastSunday.toISOString().slice(0, 10) + 'T23:59:59.999Z');
    } else if (type === "4week") {
      const fourWeeksAgo = new Date(today);
      fourWeeksAgo.setDate(today.getDate() - 27);
      setFabricCountsStart(fourWeeksAgo.toISOString().slice(0, 10) + 'T00:00:00.000Z');
      setFabricCountsEnd(today.toISOString().slice(0, 10) + 'T23:59:59.999Z');
    } else if (type === "custom" && start && end) {
      setFabricCountsStart(start);
      setFabricCountsEnd(end);
    }
  };

  useEffect(() => {
    if (earningsStart && earningsEnd) fetchEarnings(earningsStart, earningsEnd);
  }, [earningsStart, earningsEnd]);

  useEffect(() => {
    if (fabricCountsStart && fabricCountsEnd) fetchFabricCounts(fabricCountsStart, fabricCountsEnd);
  }, [fabricCountsStart, fabricCountsEnd, fetchFabricCounts]);

  useEffect(() => {
    const fetchEmployees = async () => {
      try {
        const res = await fetch("/api/employees");
        if (res.ok) {
          const data: EmployeeOption[] = await res.json();
          setEmployeesList(data);
        }
      } catch (err) {
        console.error("Failed to fetch employees", err);
      }
    };

    fetchEmployees();
  }, [user?.id, user?.role]);

  const handleEarningsFilter = (type: string, start?: string, end?: string) => {
    const today = new Date();
    if (type === "current") {
      const dayOfWeek = today.getDay();
      const monday = new Date(today);
      monday.setDate(today.getDate() - ((dayOfWeek + 6) % 7));
      setEarningsStart(monday.toISOString().slice(0, 10) + 'T00:00:00.000Z');
      setEarningsEnd(today.toISOString().slice(0, 10) + 'T23:59:59.999Z');
    } else if (type === "last") {
      const dayOfWeek = today.getDay();
      const lastMonday = new Date(today);
      lastMonday.setDate(today.getDate() - ((dayOfWeek + 6) % 7) - 7);
      const lastSunday = new Date(lastMonday);
      lastSunday.setDate(lastMonday.getDate() + 6);
      setEarningsStart(lastMonday.toISOString().slice(0, 10) + 'T00:00:00.000Z');
      setEarningsEnd(lastSunday.toISOString().slice(0, 10) + 'T23:59:59.999Z');
    } else if (type === "4week") {
      const fourWeeksAgo = new Date(today);
      fourWeeksAgo.setDate(today.getDate() - 27);
      setEarningsStart(fourWeeksAgo.toISOString().slice(0, 10) + 'T00:00:00.000Z');
      setEarningsEnd(today.toISOString().slice(0, 10) + 'T23:59:59.999Z');
    } else if (type === "custom" && start && end) {
      setEarningsStart(start);
      setEarningsEnd(end);
    }
  };

  const handleSharedStatsFilter = (type: string, start?: string, end?: string) => {
    setSharedStatsRange(type);
    handleEarningsFilter(type, start, end);
    handleFabricCountsFilter(type, start, end);
    if (type !== "custom" || (start && end)) setShowSharedStatsPicker(false);
    else if (type === "custom") setShowSharedStatsPicker(true);
  };

  useEffect(() => {
    if (user?.id) {
      fetchThreads();
    }
  }, [user?.id]);

  const fetchThreads = async () => {
    try {
      setIsLoadingThreads(true);
      const response = await fetch("/api/threads");
      if (response.ok) {
        const data = await response.json();
        setThreads(data);
      }
    } catch (error) {
      console.error("Failed to fetch threads:", error);
    } finally {
      setIsLoadingThreads(false);
    }
  };

  const getFilteredThreads = () => {
    let filteredThreads = threads;

    if (filterType !== "all") {
      filteredThreads = filteredThreads.filter(
        (thread) => thread.type === filterType,
      );
    }

    if (dateRange !== "all") {
      const now = new Date();
      let startDate: Date;

      if (dateRange === "custom") {
        if (customDateRange.startDate && customDateRange.endDate) {
          startDate = new Date(customDateRange.startDate);
          const endDate = new Date(customDateRange.endDate);
          filteredThreads = filteredThreads.filter((thread) => {
            const threadDate = new Date(thread.date);
            return threadDate >= startDate && threadDate <= endDate;
          });
        }
      } else {
        const option = DATE_RANGE_OPTIONS.find(
          (opt) => opt.value === dateRange,
        );
        if (option && option.days) {
          startDate = new Date(
            now.getTime() - option.days * 24 * 60 * 60 * 1000,
          );
          filteredThreads = filteredThreads.filter((thread) => {
            const threadDate = new Date(thread.date);
            return threadDate >= startDate;
          });
        }
      }
    }

    return filteredThreads;
  };

  if (loading) {
    return (
      <div className="bg-white rounded-lg sm:rounded-xl shadow-sm border border-gray-200 p-3 sm:p-6">
        <TableSkeleton rows={6} cols={4} />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="flex items-center justify-center py-20">
        <p className="text-gray-500 font-medium">Please log in to continue</p>
      </div>
    );
  }

  return (
    <div className="space-y-4 sm:space-y-6">

      {/* Row: Employee Earnings + Fabric Count */}
      <div className="rounded-lg border border-indigo-100 bg-indigo-50/60 p-3 sm:flex sm:items-center sm:justify-between sm:gap-4 sm:px-4">
        <div>
          <p className="text-sm font-semibold text-gray-800">Statistics date range</p>
          <p className="text-xs text-gray-500">Applies to employee earnings and fabric count.</p>
        </div>
        <div className="relative mt-2 sm:mt-0">
          <Dropdown label="" value={sharedStatsRange} onChange={(value) => handleSharedStatsFilter(value)} options={[
            { value: "current", label: "Current Week" },
            { value: "last", label: "Last Week" },
            { value: "4week", label: "Last 4 Weeks" },
            { value: "custom", label: "Custom" },
          ]} minWidth="min-w-40" />
          {sharedStatsRange === "custom" && <CustomDateRangePicker
            startDate={sharedStatsCustomRange.startDate}
            endDate={sharedStatsCustomRange.endDate}
            onStartDateChange={(date) => {
              const updated = { ...sharedStatsCustomRange, startDate: date };
              setSharedStatsCustomRange(updated);
              if (updated.startDate && updated.endDate) handleSharedStatsFilter("custom", updated.startDate + "T00:00:00.000Z", updated.endDate + "T23:59:59.999Z");
            }}
            onEndDateChange={(date) => {
              const updated = { ...sharedStatsCustomRange, endDate: date };
              setSharedStatsCustomRange(updated);
              if (updated.startDate && updated.endDate) handleSharedStatsFilter("custom", updated.startDate + "T00:00:00.000Z", updated.endDate + "T23:59:59.999Z");
            }}
            isOpen={showSharedStatsPicker}
            onClose={() => setShowSharedStatsPicker(false)}
            trigger={<div></div>}
          />}
        </div>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">

        {/* Employee Earnings */}
        <div className="bg-white rounded-lg sm:rounded-xl border border-gray-200 shadow-sm p-3 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 sm:gap-3 mb-3 sm:mb-4">
            <h3 className="text-xs sm:text-sm font-semibold text-gray-500 uppercase tracking-wider">Employee Earnings</h3>
          </div>
          {earningsLoading ? (
            <TableSkeleton rows={3} cols={3} />
          ) : (
            <EmployeeEarningsBarChart data={earnings} />
          )}
        </div>

        {/* Fabric Count by Type */}
        <div className="bg-white rounded-lg sm:rounded-xl border border-gray-200 shadow-sm p-3 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 sm:gap-3 mb-3 sm:mb-4">
            <h3 className="text-xs sm:text-sm font-semibold text-gray-500 uppercase tracking-wider">
              Fabric Count <span className="font-bold text-gray-900">- {fabricCounts.reduce((sum, f) => sum + f.count, 0)}</span>
            </h3>
            <div className="relative">
              <div className="flex items-center gap-2">
                <div>
                  <Dropdown
                    label=""
                    value={fabricCountsEmployeeId}
                    onChange={(value) => setFabricCountsEmployeeId(value)}
                    options={[
                      { value: "all", label: "All Employees" },
                      ...employeesList.map((e) => ({ value: e.id, label: e.name })),
                    ]}
                    minWidth="min-w-36"
                  />
                </div>
              </div>
            </div>
          </div>
          {fabricCountsLoading ? (
            <TableSkeleton rows={3} cols={3} />
          ) : (
            <FabricCountBarChart data={fabricCounts} />
          )}
        </div>

      </div>
      
      {/* Weekly total fabric counts */}
      <div className="bg-white rounded-lg sm:rounded-xl border border-gray-200 shadow-sm p-3 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 sm:gap-3 mb-3 sm:mb-4">
          <h3 className="text-xs sm:text-sm font-semibold text-gray-500 uppercase tracking-wider">Weekly Fabric Count</h3>
          <div className="relative">
            <Dropdown label="" value={weeklyRange} onChange={(value) => handleWeeklyRange(value)} options={[
              { value: "3months", label: "Last 3 Months" },
              { value: "6months", label: "Last 6 Months" },
              { value: "1year", label: "Last 1 Year" },
              { value: "5years", label: "Last 5 Years" },
              { value: "custom", label: "Custom" },
            ]} minWidth="min-w-36 sm:min-w-40" />
            {weeklyRange === "custom" && <CustomDateRangePicker
              startDate={weeklyCustomRange.startDate}
              endDate={weeklyCustomRange.endDate}
              onStartDateChange={(date) => {
                const updated = { ...weeklyCustomRange, startDate: date };
                setWeeklyCustomRange(updated);
                if (updated.startDate && updated.endDate) handleWeeklyRange("custom", updated.startDate, updated.endDate);
              }}
              onEndDateChange={(date) => {
                const updated = { ...weeklyCustomRange, endDate: date };
                setWeeklyCustomRange(updated);
                if (updated.startDate && updated.endDate) handleWeeklyRange("custom", updated.startDate, updated.endDate);
              }}
              isOpen={showWeeklyCustomPicker}
              onClose={() => setShowWeeklyCustomPicker(false)}
              trigger={<div></div>}
            />}
          </div>
        </div>
        {weeklyFabricCountsLoading ? <TableSkeleton rows={3} cols={2} /> : <FabricWeeklyCountLineChart data={weeklyFabricCounts} />}
      </div>

      {/* Thread Cost Trend Chart */}
      <div className="bg-white rounded-lg sm:rounded-xl border border-gray-200 shadow-sm p-3 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 sm:gap-3 mb-3 sm:mb-4">
          <h3 className="text-xs sm:text-sm font-semibold text-gray-500 uppercase tracking-wider">Thread Cost Trend</h3>
          <div className="flex flex-wrap gap-2 sm:gap-3">
            <Dropdown
              label=""
              value={filterType}
              onChange={setFilterType}
              options={[
                { value: "all", label: "All Types" },
                ...DEFAULT_THREAD_TYPES.map((type) => ({ value: type, label: type })),
              ]}
              minWidth="min-w-32 sm:min-w-40"
            />
            <div className="relative">
              <Dropdown
                label=""
                value={dateRange}
                onChange={(value) => {
                  setDateRange(value);
                  setShowCustomDatePicker(value === "custom");
                }}
                options={DATE_RANGE_OPTIONS}
                minWidth="min-w-32 sm:min-w-40"
              />
              {dateRange === "custom" && (
                <CustomDateRangePicker
                  startDate={customDateRange.startDate}
                  endDate={customDateRange.endDate}
                  onStartDateChange={(date) => setCustomDateRange((prev) => ({ ...prev, startDate: date }))}
                  onEndDateChange={(date) => setCustomDateRange((prev) => ({ ...prev, endDate: date }))}
                  isOpen={showCustomDatePicker}
                  onClose={() => setShowCustomDatePicker(false)}
                  trigger={<div></div>}
                />
              )}
            </div>
          </div>
        </div>
        {isLoadingThreads ? (
          <TableSkeleton rows={5} cols={4} />
        ) : (
          <ThreadChart threads={getFilteredThreads()} />
        )}
      </div>
    </div>
  );
}
