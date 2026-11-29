"use client";

import { Line } from "react-chartjs-2";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Tooltip,
  Legend,
  ChartOptions,
} from "chart.js";
import { formatCompactNumber } from "@/app/components/formatCompactNumber";

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Tooltip, Legend);

interface WeeklyCount { week: string; count: number; }

export default function FabricWeeklyCountLineChart({ data }: { data: WeeklyCount[] }) {
  const chartData = {
    labels: data.map(({ week }) => {
      const sunday = new Date(`${week}T00:00:00`);
      sunday.setDate(sunday.getDate() + 6);
      return sunday.toLocaleDateString("en-US", { month: "short", day: "numeric" });
    }),
    datasets: [{
      label: "Fabric count (pcs)",
      data: data.map(({ count }) => count),
      borderColor: "rgb(79, 70, 229)",
      backgroundColor: "rgba(99, 102, 241, 0.15)",
      pointBackgroundColor: "rgb(79, 70, 229)",
      pointRadius: 4,
      pointHoverRadius: 6,
      borderWidth: 2,
      tension: 0.3,
      fill: true,
    }],
  };
  const options: ChartOptions<"line"> = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
      tooltip: { callbacks: { label: (ctx) => ` ${Number(ctx.parsed.y)} pcs` } },
    },
    scales: {
      x: { grid: { display: false }, ticks: { color: "#6b7280" }, border: { display: false } },
      y: { beginAtZero: true, grid: { color: "rgba(0,0,0,0.05)" }, border: { display: false }, ticks: { precision: 0, color: "#9ca3af", callback: (value) => `${formatCompactNumber(Number(value))} pcs` } },
    },
  };

  if (data.length === 0) return <div className="w-full h-80 flex items-center justify-center rounded-xl border border-gray-200 bg-gray-50 text-sm text-gray-500">No fabric data for this period.</div>;
  return <div className="w-full h-80"><Line data={chartData} options={options} /></div>;
}
