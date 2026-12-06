import React, { useState } from "react";
import { Sailing, Profile } from "../types";
import { daysBetween, formatDateStr, clampToFY, fyFromDate } from "../utils/calc";
import { Printer, Download, X, Award, Ship, Calendar, CheckCircle2, FileText, Anchor } from "lucide-react";

interface SeaTimeTranscriptModalProps {
  isOpen: boolean;
  onClose: () => void;
  profile: Profile;
  sailings: Sailing[];
}

export default function SeaTimeTranscriptModal({
  isOpen,
  onClose,
  profile,
  sailings,
}: SeaTimeTranscriptModalProps) {
  const [selectedFY, setSelectedFY] = useState<string>("all");
  const [issuedTo, setIssuedTo] = useState<string>(profile.name || "Seafarer");
  const [remarks, setRemarks] = useState<string>(
    "This Sea Time Statement is certified based on official Continuous Discharge Certificate (CDC) and Passport entries."
  );

  if (!isOpen) return null;

  // Gather available FYs from sailings
  const fySet = new Set<string>();
  sailings.forEach((s) => {
    if (s.dep) {
      const fyY = fyFromDate(new Date(s.dep));
      fySet.add(`${fyY}-${(fyY + 1).toString().slice(-2)}`);
    }
    if (s.arr) {
      const fyY = fyFromDate(new Date(s.arr));
      fySet.add(`${fyY}-${(fyY + 1).toString().slice(-2)}`);
    }
  });
  const availableFYs = Array.from(fySet).sort().reverse();

  // Filter sailings by FY if selected
  const filteredSailings = sailings.filter((s) => {
    if (selectedFY === "all") return true;
    const fyYear = parseInt(selectedFY.split("-")[0], 10);
    if (!s.dep || !s.arr) return false;
    const daysInFY = clampToFY(new Date(s.dep), new Date(s.arr), fyYear);
    return daysInFY > 0;
  });

  // Calculate total Days
  let totalSeaDays = 0;
  filteredSailings.forEach((s) => {
    if (s.dep && s.arr) {
      if (selectedFY === "all") {
        totalSeaDays += daysBetween(new Date(s.dep), new Date(s.arr));
      } else {
        const fyYear = parseInt(selectedFY.split("-")[0], 10);
        totalSeaDays += clampToFY(new Date(s.dep), new Date(s.arr), fyYear);
      }
    }
  });

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 md:p-6 bg-[var(--overlay-bg)] backdrop-blur-md overflow-y-auto animate-fadeIn">
      <div className="bg-surface border border-app w-full max-w-4xl rounded-2xl shadow-2xl overflow-hidden flex flex-col my-auto max-h-[92vh]">
        {/* Modal Controls Bar (Hidden during print) */}
        <div className="p-4 bg-recessed border-b border-app flex flex-wrap items-center justify-between gap-3 print:hidden">
          <div className="flex items-center gap-2">
            <Award className="w-5 h-5 text-[var(--app-link)]" />
            <div>
              <h2 className="text-base font-bold text-app">Official Sea Time Statement Transcript</h2>
              <p className="text-xs text-muted-app">Generate formatted sea service transcript for DG Shipping, MCA, or Company review</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <select
              value={selectedFY}
              onChange={(e) => setSelectedFY(e.target.value)}
              className="bg-surface border border-app text-xs text-app rounded-xl px-3 py-1.5 outline-none focus:border-[var(--app-focus)]"
            >
              <option value="all">All Voyages History</option>
              {availableFYs.map((fy) => (
                <option key={fy} value={fy}>
                  FY {fy}
                </option>
              ))}
            </select>

            <button
              onClick={handlePrint}
              className="flex items-center gap-1.5 px-3.5 py-1.5 bg-[var(--app-light-accent)] hover:bg-[var(--app-primary)] text-app font-bold text-xs rounded-xl shadow-md  transition-all cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              Print / Save PDF
            </button>

            <button
              onClick={onClose}
              className="p-1.5 text-muted-app hover:text-app rounded-lg hover:bg-recessed transition-all cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Printable Transcript Certificate Container */}
        <div className="p-6 md:p-10 overflow-y-auto bg-recessed text-app print:bg-white print:text-black print:p-8">
          {/* Document Header */}
          <div className="border-b-2 border-[var(--app-primary)] pb-6 mb-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 print:border-black">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <Anchor className="w-7 h-7 text-[var(--app-link)] print:text-black" />
                <span className="text-xl font-extrabold uppercase tracking-tight text-white print:text-black">
                  SEAFARER SEA TIME TRANSCRIPT
                </span>
              </div>
              <p className="text-xs text-muted-app print:text-muted-app font-medium">
                Continuous Discharge Certificate (CDC) & Passport Verified Service Record
              </p>
            </div>

            <div className="text-right text-xs text-muted-app print:text-slate-700 font-mono">
              <div>Issued Date: {new Date().toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" })}</div>
              <div>Scope: {selectedFY === "all" ? "Complete Sailing Career" : `Financial Year ${selectedFY}`}</div>
            </div>
          </div>

          {/* Seafarer Personal Particulars Box */}
          <div className="bg-surface border border-app rounded-xl p-4 mb-6 grid grid-cols-2 md:grid-cols-4 gap-4 text-xs print:bg-slate-100 print:border-app print:text-black">
            <div>
              <span className="text-[10px] uppercase font-bold text-muted-app print:text-muted-app block">Seafarer Name</span>
              <span className="font-bold text-sm text-app print:text-black">{profile.name || "—"}</span>
            </div>
            <div>
              <span className="text-[10px] uppercase font-bold text-muted-app print:text-muted-app block">Rank / Capacity</span>
              <span className="font-bold text-sm text-[var(--app-link)] print:text-black">{profile.rank || "—"}</span>
            </div>
            <div>
              <span className="text-[10px] uppercase font-bold text-muted-app print:text-muted-app block">Primary Vessel</span>
              <span className="font-semibold text-app print:text-black">{profile.vessel || "—"}</span>
            </div>
            <div>
              <span className="text-[10px] uppercase font-bold text-muted-app print:text-muted-app block">Total Qualifying Sea Days</span>
              <span className="font-black text-sm text-[var(--app-link)] print:text-[var(--app-link)]">{totalSeaDays} Days</span>
            </div>
          </div>

          {/* Detailed Voyages Table */}
          <div className="mb-6 overflow-x-auto">
            <table className="w-full text-xs text-left border-collapse">
              <thead>
                <tr className="bg-surface text-app border-b border-app print:bg-slate-200 print:text-black print:border-app">
                  <th className="p-2.5 font-bold">#</th>
                  <th className="p-2.5 font-bold">Vessel Name</th>
                  <th className="p-2.5 font-bold">Rank</th>
                  <th className="p-2.5 font-bold">Sign-On (Departure)</th>
                  <th className="p-2.5 font-bold">Sign-Off (Arrival)</th>
                  <th className="p-2.5 font-bold">Port Verification</th>
                  <th className="p-2.5 font-bold text-right">Sea Days</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/80 print:divide-slate-300">
                {filteredSailings.map((s, idx) => {
                  const days = s.dep && s.arr ? (selectedFY === "all" ? daysBetween(new Date(s.dep), new Date(s.arr)) : clampToFY(new Date(s.dep), new Date(s.arr), parseInt(selectedFY.split("-")[0], 10))) : 0;
                  return (
                    <tr key={s.id} className="hover:bg-surface print:hover:bg-transparent">
                      <td className="p-2.5 text-muted-app font-mono print:text-slate-700">{idx + 1}</td>
                      <td className="p-2.5 font-bold text-app print:text-black">{s.vessel || "—"}</td>
                      <td className="p-2.5 text-app print:text-black">{s.rank || "—"}</td>
                      <td className="p-2.5 text-app print:text-black">{s.dep ? formatDateStr(s.dep) : "—"}</td>
                      <td className="p-2.5 text-app print:text-black">{s.arr ? formatDateStr(s.arr) : "—"}</td>
                      <td className="p-2.5">
                        <span className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold ${s.portType === "indian" ? "bg-amber-500/10 text-amber-400 print:bg-transparent print:text-black" : "bg-[var(--app-light-accent)] text-[var(--app-link)] print:bg-transparent print:text-black"}`}>
                          {s.portType === "indian" ? "Indian CDC" : "Foreign Passport"}
                        </span>
                      </td>
                      <td className="p-2.5 font-bold text-right text-app print:text-black">{days} Days</td>
                    </tr>
                  );
                })}
              </tbody>
              <tfoot>
                <tr className="bg-surface font-bold border-t-2 border-app print:bg-slate-100 print:border-black print:text-black">
                  <td colSpan={6} className="p-3 text-right uppercase text-app print:text-black">
                    Total Service Days ({selectedFY === "all" ? "Career" : `FY ${selectedFY}`}):
                  </td>
                  <td className="p-3 text-right text-sm text-[var(--app-link)] print:text-black">{totalSeaDays} Days</td>
                </tr>
              </tfoot>
            </table>
          </div>

          {/* Verification & Remarks */}
          <div className="bg-surface border border-app rounded-xl p-4 text-xs text-muted-app print:bg-transparent print:border-app print:text-slate-800">
            <span className="font-bold text-app print:text-black block mb-1">Certification & Declarations:</span>
            <p className="leading-relaxed">{remarks}</p>
          </div>

          {/* Signature Line for Print */}
          <div className="hidden print:flex justify-between items-end pt-12 mt-8 text-xs font-bold text-black border-t border-app">
            <div>
              <p>Seafarer Signature: _______________________</p>
              <p className="text-[10px] text-muted-app font-normal mt-1">Name: {profile.name}</p>
            </div>
            <div className="text-right">
              <p>Generated via Seafarer NRI &amp; Seatime Calculator</p>
              <p className="text-[10px] text-muted-app font-normal mt-1">Date: {new Date().toLocaleDateString()}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
