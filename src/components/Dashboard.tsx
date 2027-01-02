import { useAppTheme } from '../hooks/useAppTheme';
import { useState, useEffect, useRef } from "react";
import {
  Chart,
  BarController,
  DoughnutController,
  LineController,
  BarElement,
  ArcElement,
  LineElement,
  PointElement,
  CategoryScale,
  LinearScale,
  Tooltip,
  Legend,
} from "chart.js";

Chart.register(
  BarController,
  DoughnutController,
  LineController,
  BarElement,
  ArcElement,
  LineElement,
  PointElement,
  CategoryScale,
  LinearScale,
  Tooltip,
  Legend,
);
import { Sailing, FYData, Profile } from "../types";
import ActiveContractTracker from "./ActiveContractTracker";
import {
  daysBetween,
  getNriDays,
  fyFromDate,
  fyLabel,
  parseDate,
  formatDateStr,
} from "../utils/calc";
import {
  Anchor,
  BarChart3,
  Smartphone,
  ArrowRight,
  X,
  ShieldCheck,
} from "lucide-react";

interface DashboardProps {
  profile: Profile;
  sailings: Sailing[];
  fyData: Record<string, FYData>;
  onNavigate: (page: string) => void;
  onOpenVoyageModal: () => void;
  onOpenCloudModal?: () => void;
  cloudAccount?: { email: string; name: string } | null;
  advancedMode?: boolean;
}

export default function Dashboard({
  profile,
  sailings,
  fyData,
  onNavigate,
  onOpenVoyageModal,
  onOpenCloudModal,
  cloudAccount,
  advancedMode = false,
}: DashboardProps) {
  const theme = useAppTheme();
  const chartRef = useRef<HTMLCanvasElement | null>(null);
  const chartInstance = useRef<Chart | null>(null);
  const [isBannerDismissed, setIsBannerDismissed] = useState(false);

  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const curFYYear = fyFromDate(today);
  const curFYKey = fyLabel(curFYYear);
  const curFYData = fyData[curFYKey];

  // Compute values
  const outsideDays = curFYData ? curFYData.outsideDays : 0;
  const nriThreshold = getNriDays(curFYYear);
  const pct = Math.min((outsideDays / nriThreshold) * 100, 100);
  const isNRIAchieved = outsideDays >= nriThreshold;

  let totalSeaDays = 0;
  sailings.forEach((s) => {
    if (s.dep && s.arr) {
      const dep = parseDate(s.dep);
      const arr = parseDate(s.arr);
      if (arr >= dep) {
        totalSeaDays += daysBetween(dep, arr);
      }
    }
  });

  const recentVoyages = [...sailings]
    .sort((a, b) => parseDate(b.dep).getTime() - parseDate(a.dep).getTime())
    .slice(0, 5);

  const latestDeparture = recentVoyages[0]?.dep
    ? formatDateStr(parseDate(recentVoyages[0].dep))
    : "—";

  // Setup Chart.js
  useEffect(() => {
    if (!chartRef.current) return;

    const ctx = chartRef.current.getContext("2d");
    if (!ctx) return;

    const fyKeys = Object.keys(fyData).sort();
    if (fyKeys.length === 0) {
      if (chartInstance.current) {
        chartInstance.current.destroy();
        chartInstance.current = null;
      }
      return;
    }

    const labels = fyKeys;
    const data = fyKeys.map((key) => fyData[key].outsideDays);
    const themeStyles = getComputedStyle(document.documentElement);
    const chartAccent =
      themeStyles.getPropertyValue("--app-primary").trim() || "#2F6B4F";
    const chartTextColor =
      themeStyles.getPropertyValue("--app-muted").trim() || "#5D665F";
    const bgColors = fyKeys.map(() => chartAccent);

    if (chartInstance.current) {
      chartInstance.current.destroy();
    }

    chartInstance.current = new Chart(ctx, {
      type: "bar",
      data: {
        labels,
        datasets: [
          {
            label: "Days Outside India",
            data,
            backgroundColor: bgColors,
            borderRadius: 8,
            borderSkipped: false,
            barThickness: Math.min(
              40,
              Math.floor(chartRef.current.parentElement?.clientWidth || 200) /
                (fyKeys.length * 2),
            ),
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: {
              label: (context) => {
                const val = context.parsed.y;
                const f = fyKeys[context.dataIndex];
                const threshold = getNriDays(fyData[f].fyYear);
                return `${val}d / ${threshold}d Target`;
              },
            },
          },
        },
        scales: {
          x: {
            grid: { display: false },
            ticks: {
              color: chartTextColor,
              font: { family: "Inter", size: 11 },
            },
          },
          y: {
            beginAtZero: true,
            max: Math.max(...data, 220),
            grid: {
              color:
                theme === "dark"
                  ? themeStyles.getPropertyValue("--app-border").trim()
                  : themeStyles.getPropertyValue("--app-border").trim(),
            },
            ticks: {
              color: chartTextColor,
              font: { family: "Inter", size: 11 },
            },
          },
        },
      },
      plugins: [
        {
          id: "nriTargetLine",
          afterDraw(chart) {
            const { ctx, chartArea, scales } = chart;
            if (!chartArea || !scales.y) return;
            const yVal = getNriDays(curFYYear);
            const yPixel = scales.y.getPixelForValue(yVal);
            ctx.save();
            ctx.strokeStyle = theme === "dark" ? "#FBBF24" : "#9A6700";
            ctx.lineWidth = 1.5;
            ctx.setLineDash([6, 4]);
            ctx.beginPath();
            ctx.moveTo(chartArea.left, yPixel);
            ctx.lineTo(chartArea.right, yPixel);
            ctx.stroke();
            ctx.setLineDash([]);
            ctx.fillStyle = theme === "dark" ? "#FBBF24" : "#8A5A00";
            ctx.font = "11px Inter";
            ctx.textAlign = "right";
            ctx.fillText(`${yVal}d Target`, chartArea.right, yPixel - 4);
            ctx.restore();
          },
        },
      ],
    });

    return () => {
      if (chartInstance.current) {
        chartInstance.current.destroy();
        chartInstance.current = null;
      }
    };
  }, [fyData, theme]);

  return (
    <div
      id="page-dashboard"
      className="page active animate-fadeUp dashboard-page w-full max-w-full overflow-x-hidden"
    >
      <div className="max-w-7xl mx-auto p-3 sm:p-4 md:p-6 lg:p-8 pb-4 md:pb-6 w-full dashboard-container">
        {/* Local Storage Reminder Banner */}
        {!cloudAccount && !isBannerDismissed && (
          <div className="card-surface rounded-2xl p-3 mb-4 flex items-center justify-between gap-3 min-w-0">
            <div className="flex items-center gap-2 min-w-0 flex-1">
              <div className="w-6 h-6 sm:w-7 sm:h-7 rounded-lg bg-recessed text-app border border-app flex items-center justify-center shrink-0">
                <Smartphone className="w-3.5 h-3.5" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="text-xs font-semibold text-app truncate">
                    Guest Mode
                  </span>
                  <span className="text-xs bg-recessed text-muted-app px-2 py-1 rounded-md border border-app shrink-0">
                    Local Storage
                  </span>
                </div>
                <p className="text-xs text-muted-app truncate mt-1">
                  Voyage records stay on this device
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <button
                onClick={onOpenCloudModal}
                className="min-h-11 px-3 rounded-lg bg-recessed hover:bg-surface border border-app text-app text-xs font-semibold transition-colors flex items-center gap-1 cursor-pointer shrink-0"
              >
                <span>Account</span>
                <ArrowRight className="w-3 h-3" />
              </button>
              <button
                onClick={() => setIsBannerDismissed(true)}
                className="min-h-11 min-w-11 text-muted-app hover:text-app rounded-lg cursor-pointer border border-app bg-surface flex items-center justify-center"
                type="button"
                aria-label="Dismiss local storage notice"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}

        <header className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-2 mb-5 lg:mb-6 dashboard-heading">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-app dashboard-kicker">
              Financial year {curFYKey}
            </p>
            <h1 className="text-2xl lg:text-3xl font-semibold tracking-tight text-app mt-1">
              Overview
            </h1>
            <p className="text-sm text-muted-app mt-1">
              {profile.name || "Seafarer"} · NRI position and recorded sea service
            </p>
          </div>
          <time
            dateTime={now.toISOString()}
            className="text-xs text-muted-app font-mono sm:text-right"
          >
            {now.toLocaleDateString("en-IN", {
              weekday: "short",
              year: "numeric",
              month: "short",
              day: "numeric",
            })}
          </time>
        </header>

        {/* Current financial-year position */}
        <section
          aria-label="Current financial-year status"
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-3 lg:gap-4 mb-5 lg:mb-6 dashboard-metrics"
        >
          <article className="card-surface md:col-span-2 lg:col-span-7 rounded-2xl p-5 lg:p-6 min-w-0 dashboard-nri-panel">
            <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-muted-app dashboard-kicker">
                  NRI days · FY {curFYKey}
                </p>
                <div className="flex items-baseline gap-2 mt-1">
                  <span className="text-3xl lg:text-4xl font-bold font-mono tabular-nums text-app dashboard-nri-value">
                    {outsideDays}
                  </span>
                  <span className="text-sm text-muted-app">
                    of {nriThreshold} days
                  </span>
                </div>
              </div>
              <span className="text-xs font-semibold text-[var(--app-primary)] bg-recessed border border-app rounded-full px-3 py-1.5">
                {curFYData
                  ? isNRIAchieved
                    ? "Target reached"
                    : `${Math.max(nriThreshold - outsideDays, 0)} days to target`
                  : "No current-FY data"}
              </span>
            </div>
            <div
              role="progressbar"
              aria-label="NRI days recorded this financial year"
              aria-valuemin={0}
              aria-valuemax={nriThreshold}
              aria-valuenow={Math.min(Math.max(outsideDays, 0), nriThreshold)}
              aria-valuetext={`${outsideDays} of ${nriThreshold} days`}
              className="w-full h-2.5 bg-recessed border border-app rounded-full overflow-hidden"
            >
              <div
                className="h-full rounded-full bg-[var(--app-primary)] transition-[width] duration-500"
                style={{ width: `${pct}%` }}
              />
            </div>
            <p className="text-xs text-muted-app mt-3">
              {curFYData
                ? "Recorded days outside India toward your NRI target."
                : "Add a voyage to start tracking this financial year."}
            </p>
          </article>

          <article className="card-surface lg:col-span-2 rounded-2xl p-4 lg:p-5 flex flex-col justify-between min-w-0 dashboard-stat dashboard-stat--sea">
            <p className="text-xs font-semibold text-muted-app">
              Sea days recorded
            </p>
            <p className="text-2xl lg:text-3xl font-bold font-mono tabular-nums text-app mt-2">
              {totalSeaDays.toLocaleString()}
            </p>
            <p className="text-xs text-muted-app mt-1">
              Across logged voyages
            </p>
          </article>

          <article className="card-surface lg:col-span-3 rounded-2xl p-4 lg:p-5 flex flex-col justify-between min-w-0 dashboard-stat dashboard-stat--departure">
            <p className="text-xs font-semibold text-muted-app">
              Latest departure
            </p>
            <p className="text-xl lg:text-2xl font-bold font-mono tabular-nums text-app mt-2">
              {latestDeparture}
            </p>
            <p className="text-xs text-muted-app mt-1">
              {recentVoyages.length ? "Most recently logged voyage" : "No voyages recorded"}
            </p>
          </article>
        </section>

        {/* Quick actions */}
        {advancedMode && <div className="grid grid-cols-2 md:grid-cols-4 gap-2 md:gap-3 lg:gap-4 mb-5 lg:mb-6 dashboard-actions">
          <button
            onClick={onOpenVoyageModal}
            className="btn-primary-cta min-h-11 w-full px-3 lg:px-4 lg:py-4 font-semibold text-xs lg:text-sm dashboard-action dashboard-action--primary"
          >
            <span className="text-lg lg:text-2xl leading-none">+</span> Log
            Voyage
          </button>
          <button
            onClick={() => onNavigate("nri")}
            className="min-h-11 px-3 py-2.5 lg:px-4 lg:py-4 rounded-xl font-semibold text-xs lg:text-sm bg-surface hover:bg-recessed text-app border border-app cursor-pointer text-center transition-colors dashboard-action dashboard-action--secondary"
          >
            NRI Status
          </button>
          <button
            onClick={() => onNavigate("fy")}
            className="min-h-11 px-3 py-2.5 lg:px-4 lg:py-4 rounded-xl font-semibold text-xs lg:text-sm bg-surface hover:bg-recessed text-app border border-app cursor-pointer text-center transition-colors dashboard-action dashboard-action--secondary"
          >
            FY Overview
          </button>
          <button
            onClick={() => onNavigate("sea")}
            className="min-h-11 px-3 py-2.5 lg:px-4 lg:py-4 rounded-xl font-semibold text-xs lg:text-sm bg-surface hover:bg-recessed text-app border border-app cursor-pointer text-center transition-colors dashboard-action dashboard-action--secondary"
          >
            Analytics
          </button>
        </div>

        }

        {/* Active Contract & NRI Target Predictor */}
        <ActiveContractTracker fyData={Object.values(fyData)} advancedMode={advancedMode} />

        <>
        {/* Recent voyages stay visible in Simple mode; the chart remains an advanced detail. */}
        <section
          aria-label="Voyage activity and financial-year history"
          className="grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-6"
        >
          {/* Recent voyages */}
          <div className={`${advancedMode ? "lg:col-span-5" : "lg:col-span-12"} card-surface rounded-2xl p-4 lg:p-6 flex flex-col justify-between min-w-0 dashboard-ledger`}>
            <div className="flex justify-between items-center mb-3 lg:mb-5">
              <h2 id="recent-voyages-heading" className="text-sm font-semibold text-app">
                Recent voyages
              </h2>
              <button
                onClick={() => onNavigate("log")}
                className="min-h-11 px-3 text-xs font-semibold text-[var(--app-primary)] hover:underline cursor-pointer border-none bg-transparent"
              >
                View All
              </button>
            </div>

            <div className="divide-y divide-app max-h-[200px] lg:max-h-[300px] overflow-y-auto pr-2 custom-scrollbar">
              {recentVoyages.length === 0 ? (
                <div className="text-center py-8 lg:py-16 text-muted-app flex flex-col items-center justify-center dashboard-empty-state">
                  <Anchor
                    className="w-8 h-8 lg:w-12 lg:h-12 text-muted-app opacity-40 mb-2"
                    strokeWidth={1.5}
                  />
                  <h4 className="text-xs lg:text-base font-semibold text-app">
                    No voyages recorded
                  </h4>
                  <p className="text-[11px] lg:text-sm text-muted-app mt-1 max-w-[220px] mx-auto leading-relaxed">
                    Your latest sailings will appear here.
                  </p>
                </div>
              ) : (
                recentVoyages.map((s) => {
                  const dep = s.dep ? new Date(s.dep) : null;
                  const arr = s.arr ? new Date(s.arr) : null;
                  const days =
                    dep && arr && arr >= dep ? daysBetween(dep, arr) : 0;
                  const pillClass = "bg-recessed text-app border-app";

                  return (
                    <div
                      key={s.id}
                      className="py-2.5 lg:py-3.5 flex justify-between items-center gap-3 px-2 lg:px-3 rounded-xl"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="font-semibold text-xs lg:text-base text-app truncate">
                          {s.vessel || "Unnamed Vessel"}
                        </div>
                        <div className="text-xs font-mono text-muted-app mt-1">
                          {dep?.toLocaleDateString("en-IN", {
                            day: "2-digit",
                            month: "short",
                          })}{" "}
                          →{" "}
                          {arr?.toLocaleDateString("en-IN", {
                            day: "2-digit",
                            month: "short",
                          })}
                        </div>
                      </div>
                      <span
                        className={`text-[11px] lg:text-sm font-semibold font-mono border rounded-full px-2.5 lg:px-3 py-0.5 lg:py-1 shrink-0 ${pillClass}`}
                      >
                        {days}d
                      </span>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {advancedMode && (
          {/* Bar Chart (Right / Bento Wide) */}
          <section aria-labelledby="fy-summary-heading" className="lg:col-span-7 card-surface rounded-2xl p-4 lg:p-6 flex flex-col justify-between min-w-0 dashboard-chart">
            <h2 id="fy-summary-heading" className="text-sm font-semibold text-app mb-3 lg:mb-5">
              Outside-India days by financial year
            </h2>
            <div className="relative w-full h-[200px] md:h-[260px] lg:h-[300px] flex-1">
              {Object.keys(fyData).length === 0 ? (
                <div className="absolute inset-0 flex flex-col items-center justify-center text-muted-app text-center dashboard-empty-state">
                  <BarChart3 className="w-7 h-7 text-muted-app opacity-40 mb-1" />
                  <p className="text-xs font-semibold text-app">No financial-year data yet</p>
                  <p className="text-[10px] text-muted-app mt-0.5">
                    Add voyages to view charts
                  </p>
                </div>
              ) : (
                <canvas
                  ref={chartRef}
                  role="img"
                  aria-label="Bar chart comparing outside-India days with the NRI target for each financial year"
                  className="w-full h-full"
                ></canvas>
              )}
            </div>
          </section>
          )}
        </section>
          </>
        )}
      </div>
    </div>
  );
}
