import React, { useState, useEffect } from "react";
import { Sailing } from "../types";
import { parseDate } from "../utils/calc";
import { Anchor, Globe } from "lucide-react";

interface VoyageModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (data: {
    dep: string;
    arr: string;
    vessel: string;
    rank: string;
    portType: "indian" | "foreign";
    monthlySalary?: number;
  }) => void;
  editingSailing: Sailing | null;
  defaultVessel: string;
  defaultRank: string;
}

export default function VoyageModal({
  isOpen,
  onClose,
  onSave,
  editingSailing,
  defaultVessel,
  defaultRank,
}: VoyageModalProps) {
  const [dep, setDep] = useState("");
  const [arr, setArr] = useState("");
  const [vessel, setVessel] = useState("");
  const [rank, setRank] = useState("");
  const [portType, setPortType] = useState<"indian" | "foreign">("indian");
  const [monthlySalary, setMonthlySalary] = useState<number | "">("");

  const [depError, setDepError] = useState("");
  const [arrError, setArrError] = useState("");
  const [activeTemplate, setActiveTemplate] = useState<number | null>(null);

  // Sync state with editing data when modal opens
  useEffect(() => {
    if (isOpen) {
      if (editingSailing) {
        setDep(editingSailing.dep);
        setArr(editingSailing.arr);
        setVessel(editingSailing.vessel || "");
        setRank(editingSailing.rank || "");
        setPortType(editingSailing.portType);
        setMonthlySalary(editingSailing.monthlySalary || "");
      } else {
        setDep("");
        setArr("");
        setVessel(defaultVessel);
        setRank(defaultRank);
        setMonthlySalary("");

        setPortType("indian");
      }
      setDepError("");
      setArrError("");
      setActiveTemplate(null);
    }
  }, [isOpen, editingSailing, defaultVessel, defaultRank]);

  const applyTemplate = (days: number) => {
    let baseDep = dep;
    const pad = (n: number) => String(n).padStart(2, "0");
    if (!baseDep) {
      const today = new Date();
      baseDep = `${today.getFullYear()}-${pad(today.getMonth() + 1)}-${pad(today.getDate())}`;
      setDep(baseDep);
    }
    const depDate = parseDate(baseDep);
    const arrDate = new Date(
      depDate.getFullYear(),
      depDate.getMonth(),
      depDate.getDate() + days - 1,
    );
    const arrStr = `${arrDate.getFullYear()}-${pad(arrDate.getMonth() + 1)}-${pad(arrDate.getDate())}`;
    setArr(arrStr);
    setActiveTemplate(days);
  };

  const handleSave = () => {
    let valid = true;
    if (!dep) {
      setDepError("Departure date is required");
      valid = false;
    } else {
      setDepError("");
    }

    if (!arr) {
      setArrError("Arrival date is required");
      valid = false;
    } else if (dep && arr && new Date(arr) < new Date(dep)) {
      setArrError("Arrival must be on or after departure");
      valid = false;
    } else {
      setArrError("");
    }

    if (!valid) return;

    onSave({
      dep,
      arr,
      vessel,
      rank,
      portType,
      monthlySalary: monthlySalary === "" ? undefined : monthlySalary,
    });
  };

  if (!isOpen) return null;

  return (
    <div className="modal-overlay fixed inset-0 z-[200] flex max-sm:items-end sm:items-center justify-center p-0 sm:p-4">
      {/* Backdrop overlay */}
      <div
        className="fixed inset-0 bg-transparent backdrop-blur-sm transition-opacity"
        onClick={onClose}
      ></div>

      {/* Dialog container - Bottom sheet on mobile, modal on desktop */}
      <section role="dialog" aria-modal="true" aria-labelledby="modal-title" className="relative z-10 flex w-full max-w-lg max-sm:max-h-[92vh] flex-col overflow-hidden border border-app bg-surface text-app shadow-2xl max-sm:rounded-t-3xl max-sm:rounded-b-none sm:rounded-2xl animate-fadeUp">
        {/* Mobile Pull Indicator Bar */}
        <div className="sm:hidden w-12 h-1.5 bg-[var(--app-border)] rounded-full mx-auto my-2.5 shrink-0"></div>

        {/* Modal Header */}
        <div className="flex items-center justify-between px-5 sm:px-6 py-3.5 sm:py-5 border-b border-app bg-recessed shrink-0">
          <h3
            className="text-base sm:text-lg font-semibold text-app"
            id="modal-title"
          >
            {editingSailing ? "Edit Voyage" : "Log New Voyage"}
          </h3>
          <button
            onClick={onClose}
            className="btn-secondary min-w-11 px-2"
            aria-label="Close voyage editor"
          >
            &times;
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-5 sm:p-6 overflow-y-auto max-h-[70vh] space-y-4">
          {/* Quick-add templates */}
          <div className="flex flex-wrap gap-2">
            {[90, 180, 270, 365].map((days) => {
              const label =
                days === 365 ? "1 year" : `${Math.floor(days / 30)} months`;
              const isSelected = activeTemplate === days;
              return (
                <button
                  key={days}
                  type="button"
                  onClick={() => applyTemplate(days)}
                  className={`min-h-11 px-3 py-2 rounded-lg border text-xs font-semibold cursor-pointer transition-colors ${
                    isSelected
                      ? "bg-[var(--app-light-accent)] border-[var(--app-primary)] text-[var(--app-primary)]"
                      : "bg-surface border-app text-muted-app hover:text-app"
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>

          {/* Port Type Toggle */}
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
              Port Type
            </label>
            <div role="group" aria-label="Port type" className="flex bg-recessed border border-app rounded-xl overflow-hidden p-1">
              <button
                type="button"
                onClick={() => setPortType("indian")}
                className={`flex-1 text-xs font-bold py-2 rounded-lg border-none cursor-pointer transition-colors flex items-center justify-center gap-1.5 ${
                  portType === "indian"
                    ? "bg-[var(--app-primary)] text-[var(--app-primary-contrast)]"
                    : "bg-transparent text-muted-app hover:text-app"
                }`}
              >
                <Anchor className="w-3.5 h-3.5" /> Indian Port (CDC)
              </button>
              <button
                type="button"
                onClick={() => setPortType("foreign")}
                className={`flex-1 text-xs font-bold border-none cursor-pointer py-2 rounded-lg transition-colors flex items-center justify-center gap-1.5 ${
                  portType === "foreign"
                    ? "bg-[var(--app-primary)] text-[var(--app-primary-contrast)]"
                    : "bg-transparent text-muted-app hover:text-app"
                }`}
              >
                <Globe className="w-3.5 h-3.5" /> Foreign Port (Passport)
              </button>
            </div>
          </div>

          {/* Dates grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="flex flex-col gap-1.5">
              <label htmlFor="voyage-departure" className="form-label">
                Sign on / departure *
              </label>
              <input
                id="voyage-departure"
                type="date"
                value={dep}
                onChange={(e) => {
                  setDep(e.target.value);
                  setDepError("");
                }}
                className={`form-control font-mono ${
                  depError
                    ? "border-red-500 ring-1 ring-red-500/10"
                    : "border-slate-800"
                }`}
              />
              {depError && (
                <span className="text-[11px] text-red-500 font-medium font-sans">
                  {depError}
                </span>
              )}
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="voyage-arrival" className="form-label">
                Sign off / arrival *
              </label>
              <input
                id="voyage-arrival"
                type="date"
                value={arr}
                onChange={(e) => {
                  setArr(e.target.value);
                  setArrError("");
                }}
                className={`form-control font-mono ${
                  arrError
                    ? "border-red-500 ring-1 ring-red-500/10"
                    : "border-slate-800"
                }`}
              />
              {arrError && (
                <span className="text-[11px] text-red-400 font-medium">
                  {arrError}
                </span>
              )}
            </div>
          </div>

          {/* Vessel & Rank Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="flex flex-col gap-1.5">
              <label htmlFor="voyage-vessel" className="form-label">
                Vessel name
              </label>
              <input
                id="voyage-vessel"
                type="text"
                value={vessel}
                placeholder="e.g. MV Ocean Star"
                onChange={(e) => setVessel(e.target.value)}
                className="form-control"
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <label htmlFor="voyage-rank" className="form-label">
                Rank on board
              </label>
              <input
                id="voyage-rank"
                type="text"
                value={rank}
                placeholder="e.g. 3rd Officer"
                onChange={(e) => setRank(e.target.value)}
                className="form-control"
              />
            </div>
          </div>

          {/* Salary Block */}
          <div className="flex flex-col gap-1.5 mt-2">
            <label htmlFor="voyage-monthly-salary" className="form-label flex justify-between items-center">
              <span>Monthly Gross Salary (USD/month)</span>
              <span className="text-xs text-muted-app font-normal">
                Optional
              </span>
            </label>
            <div className="flex gap-2">
              <input
                id="voyage-monthly-salary"
                type="number"
                value={monthlySalary}
                placeholder="e.g. 4000  (Basic + Fixed OT)"
                min="0"
                onChange={(e) => {
                  const val =
                    e.target.value === ""
                      ? ""
                      : Math.max(0, parseFloat(e.target.value) || 0);
                  setMonthlySalary(val);
                }}
                className="form-control flex-1 font-mono"
              />
            </div>
            <p className="text-xs text-muted-app leading-normal">
              Salary + conversion rate will be used to automatically project
              earnings and calculate estimated Indian Income Tax slabs.
            </p>
          </div>
        </div>

        {/* Modal Footer */}
        <footer className="flex gap-2.5 p-5 border-t border-app bg-recessed">
          <button
            onClick={onClose}
            className="btn-secondary flex-1"
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            className="btn-primary-cta flex-1"
          >
            Save Voyage
          </button>
        </div>
      </section>
    </div>
  );
}
