import { useState } from "react";
import { FYData } from "../types";
import { daysBetween, fyFromDate, getNriDays, parseDate, formatDateStr } from "../utils/calc";
import { projectContractMilestone } from "../utils/contractProjection.js";
import { Ship, Calendar, CheckCircle2, AlertTriangle } from "lucide-react";

interface ActiveContractTrackerProps {
  fyData: FYData[];
  advancedMode?: boolean;
}

function toLocalDateInputValue(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export default function ActiveContractTracker({ fyData, advancedMode = false }: ActiveContractTrackerProps) {
  const now = new Date();
  const todayStr = toLocalDateInputValue(now);
  const currentFYYear = fyFromDate(now);
  const currentFYKey = `${currentFYYear}-${(currentFYYear + 1).toString().slice(-2)}`;

  // Inputs
  const [signOnDate, setSignOnDate] = useState<string>(todayStr);
  const [contractMonths, setContractMonths] = useState<number>(4);
  const [targetNRIDays, setTargetNRIDays] = useState<number>(() => getNriDays(currentFYYear));

  // Find existing completed days outside India in current FY
  const curFYObj = fyData.find((f) => f.fyYear === currentFYYear);
  const existingFYOutsideDays = curFYObj ? curFYObj.outsideDays : 0;

  // Calculate estimated sign-off date
  const signOn = parseDate(signOnDate || todayStr);
  const estimatedSignOff = new Date(signOn);
  estimatedSignOff.setMonth(estimatedSignOff.getMonth() + contractMonths);
  const estimatedSignOffStr = toLocalDateInputValue(estimatedSignOff);

  // Total Contract Duration Days
  const totalContractDays = daysBetween(signOn, estimatedSignOff);

  // Today progress
  let daysServed = 0;

  if (now >= signOn) {
    daysServed =
      now <= estimatedSignOff
        ? daysBetween(signOn, now)
        : totalContractDays;
  }

  // Days needed in current FY to reach target NRI status
  const neededNRIDaysInFY = Math.max(0, targetNRIDays - existingFYOutsideDays);

  // Calculate exact date in current FY when NRI status is achieved
  let nriAchievedDateStr = "—";
  let contractReachesNRI = false;

  if (neededNRIDaysInFY <= 0) {
    nriAchievedDateStr = "Already Achieved NRI Status!";
    contractReachesNRI = true;
  } else {
    const projection = projectContractMilestone({
      signOnDate: signOn,
      signOffDate: estimatedSignOff,
      financialYearStart: new Date(currentFYYear, 3, 1),
      financialYearEnd: new Date(currentFYYear + 1, 2, 31),
      requiredDays: neededNRIDaysInFY,
    });

    nriAchievedDateStr = projection.targetDate
      ? formatDateStr(toLocalDateInputValue(projection.targetDate))
      : "Not within this FY";
    contractReachesNRI = projection.contractReachesTarget;
  }

  const progressPct = Math.min(100, Math.max(0, Math.round((daysServed / (totalContractDays || 1)) * 100)));

  return (
    <div className="card-surface rounded-2xl p-5 md:p-6 mb-8 dashboard-contract-panel">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6 dashboard-contract-heading">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="w-1 h-5 bg-[var(--app-primary)] rounded-sm"></span>
            <h2 className="text-xl font-bold text-app flex items-center gap-2">
              <Ship className="w-5 h-5 text-[var(--app-primary)]" />
              {advancedMode ? "Active Contract & NRI Target Predictor" : "Active Contract Calculator"}
            </h2>
          </div>
          <p className="text-xs text-muted-app">
            {advancedMode
              ? `Estimate when your selected ${targetNRIDays}-day NRI target aligns with the planned contract dates. This is a planning estimate, not a tax-status determination.`
              : "Enter your sign-on date and contract duration to estimate your sign-off date."}
          </p>
        </div>

        <div className="bg-recessed border border-app rounded-xl px-3 py-1.5 text-xs font-mono text-[var(--app-primary)] flex items-center gap-2">
          <Calendar className="w-4 h-4 text-muted-app" />
          <span>Current FY: {currentFYKey}</span>
        </div>
      </div>

      {/* Input Configuration Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 mb-6 bg-recessed p-4 rounded-xl border border-app dashboard-contract-fields">
        <div>
          <label htmlFor="contract-sign-on-date" className="block text-xs font-semibold text-muted-app mb-1">Sign-on date</label>
          <input
            id="contract-sign-on-date"
            type="date"
            value={signOnDate}
            onChange={(e) => setSignOnDate(e.target.value)}
            className="w-full min-h-11 bg-surface border border-app focus:border-[var(--app-primary)] rounded-lg px-2.5 py-2 text-xs text-app outline-none"
          />
        </div>

        <div>
          <label htmlFor="contract-duration" className="block text-xs font-semibold text-muted-app mb-1">Contract duration</label>
          <select
            id="contract-duration"
            value={contractMonths}
            onChange={(e) => setContractMonths(parseInt(e.target.value, 10))}
            className="w-full min-h-11 bg-surface border border-app focus:border-[var(--app-primary)] rounded-lg px-2.5 py-2 text-xs text-app outline-none"
          >
            <option value={2}>2 Months</option>
            <option value={3}>3 Months</option>
            <option value={4}>4 Months (+/- 1m)</option>
            <option value={5}>5 Months</option>
            <option value={6}>6 Months</option>
            <option value={8}>8 Months</option>
            <option value={9}>9 Months</option>
          </select>
        </div>

        {advancedMode && (
        <div>
          <label htmlFor="nri-target-days" className="block text-xs font-semibold text-muted-app mb-1">NRI target days in FY</label>
          <select
            id="nri-target-days"
            value={targetNRIDays}
            onChange={(e) => setTargetNRIDays(parseInt(e.target.value, 10))}
            className="w-full min-h-11 bg-surface border border-app focus:border-[var(--app-primary)] rounded-lg px-2.5 py-2 text-xs text-app outline-none"
          >
            <option value={getNriDays(currentFYYear)}>{getNriDays(currentFYYear)} Days (FY standard rule)</option>
            <option value={182}>182 Days (General NRI Rule)</option>
            <option value={120}>120 Days (High Income &gt; ₹15 Lakh Rule)</option>
          </select>
        </div>
        )}

      </div>

      {/* Contract Progress & NRI Prediction Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-6">
        {/* Progress Bar Card */}
        <div className="lg:col-span-2 bg-surface border border-app rounded-xl p-4 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between text-xs mb-2">
              <span className="font-bold text-app">Contract Progress</span>
              <span className="font-mono font-bold text-[var(--app-primary)]">{progressPct}% Complete</span>
            </div>

            {/* Visual Bar */}
            <div className="w-full bg-recessed h-3.5 rounded-full overflow-hidden p-0.5 border border-app mb-3">
              <div
                className="bg-[var(--app-primary)] h-full rounded-full transition-[width] duration-500"
                style={{ width: `${progressPct}%` }}
              ></div>
            </div>

            <div className="grid grid-cols-3 text-center gap-2 text-xs pt-2 border-t border-app">
              <div>
                <span className="text-[10px] text-muted-app block">Sign-On Date</span>
                <span className="font-bold text-app">{formatDateStr(signOnDate)}</span>
              </div>
              <div>
                <span className="text-[10px] text-muted-app block">Days Served / Total</span>
                <span className="font-bold text-[var(--app-primary)]">{daysServed} / {totalContractDays}d</span>
              </div>
              <div>
                <span className="text-[10px] text-muted-app block">Est. Sign-Off Date</span>
                <span className="font-bold text-app">{formatDateStr(estimatedSignOffStr)}</span>
              </div>
            </div>
          </div>
        </div>

        {/* NRI Milestone Predictor Card */}
{advancedMode && (
        <div className="bg-surface border border-app rounded-xl p-4 flex flex-col justify-between text-app">
          <div>
            <div className="flex items-center justify-between gap-2 mb-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-muted-app">
                NRI target estimate
              </span>
              {contractReachesNRI ? (
                <CheckCircle2 className="w-5 h-5 text-[var(--app-primary)]" />
              ) : (
                <AlertTriangle className="w-5 h-5 text-amber-600" />
              )}
            </div>

            <div className="text-xs text-app mb-2">
              Current FY Days: <span className="font-bold text-app">{existingFYOutsideDays}d</span> | Needed:{" "}
              <span className="font-bold text-[var(--app-primary)]">{neededNRIDaysInFY}d</span>
            </div>

            <div className="bg-surface p-3 rounded-lg border border-app mb-3">
              <div className="text-[10px] text-muted-app uppercase font-bold">Estimated NRI Milestone Date</div>
              <div className="text-base font-extrabold text-[var(--app-primary)] mt-0.5">{nriAchievedDateStr}</div>
            </div>

            {!contractReachesNRI && neededNRIDaysInFY > 0 && (
              <p className="text-xs text-muted-app leading-relaxed">
                {nriAchievedDateStr === "Not within this FY"
                  ? `The remaining ${neededNRIDaysInFY} days cannot be reached within FY ${currentFYKey}.`
                  : "The planned contract ends before the selected NRI target date. Review the sign-off date or contract duration."}
              </p>
            )}

            {contractReachesNRI && neededNRIDaysInFY > 0 && (
              <p className="text-xs text-muted-app leading-relaxed">
                This contract is projected to meet the selected {targetNRIDays}-day NRI target in FY {currentFYKey}.
              </p>
            )}
          </div>
        </div>
        )}
      </div>
    </div>
  );
}
