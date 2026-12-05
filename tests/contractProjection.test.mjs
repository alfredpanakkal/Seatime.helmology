import assert from "node:assert/strict";
import test from "node:test";
import { projectContractMilestone } from "../src/utils/contractProjection.js";

const date = (year, month, day) => new Date(year, month - 1, day);
const fyStart = date(2026, 4, 1);
const fyEnd = date(2027, 3, 31);

test("counts the sign-on date as day one", () => {
  const result = projectContractMilestone({
    signOnDate: date(2026, 4, 1),
    signOffDate: date(2026, 4, 30),
    financialYearStart: fyStart,
    financialYearEnd: fyEnd,
    requiredDays: 1,
  });

  assert.equal(result.withinFinancialYear, true);
  assert.equal(result.targetDate?.getTime(), date(2026, 4, 1).getTime());
  assert.equal(result.contractReachesTarget, true);
});

test("starts projection at FY start when the contract signs on earlier", () => {
  const result = projectContractMilestone({
    signOnDate: date(2026, 3, 20),
    signOffDate: date(2026, 4, 20),
    financialYearStart: fyStart,
    financialYearEnd: fyEnd,
    requiredDays: 3,
  });

  assert.equal(result.targetDate?.getTime(), date(2026, 4, 3).getTime());
  assert.equal(result.contractReachesTarget, true);
});

test("reports when the contract ends before the target date", () => {
  const result = projectContractMilestone({
    signOnDate: date(2026, 4, 1),
    signOffDate: date(2026, 4, 2),
    financialYearStart: fyStart,
    financialYearEnd: fyEnd,
    requiredDays: 3,
  });

  assert.equal(result.withinFinancialYear, true);
  assert.equal(result.targetDate?.getTime(), date(2026, 4, 3).getTime());
  assert.equal(result.contractReachesTarget, false);
});

test("does not project a target beyond the current FY", () => {
  const result = projectContractMilestone({
    signOnDate: date(2027, 3, 30),
    signOffDate: date(2027, 4, 30),
    financialYearStart: fyStart,
    financialYearEnd: fyEnd,
    requiredDays: 3,
  });

  assert.equal(result.targetDate, null);
  assert.equal(result.withinFinancialYear, false);
  assert.equal(result.contractReachesTarget, false);
});

test("rejects a sign-on date after the selected FY", () => {
  const result = projectContractMilestone({
    signOnDate: date(2027, 4, 1),
    signOffDate: date(2027, 8, 1),
    financialYearStart: fyStart,
    financialYearEnd: fyEnd,
    requiredDays: 1,
  });

  assert.equal(result.withinFinancialYear, false);
  assert.equal(result.contractReachesTarget, false);
});

test("accepts a milestone on the final day of the financial year", () => {
  const result = projectContractMilestone({
    signOnDate: fyEnd,
    signOffDate: fyEnd,
    financialYearStart: fyStart,
    financialYearEnd: fyEnd,
    requiredDays: 1,
  });

  assert.equal(result.targetDate?.getTime(), fyEnd.getTime());
  assert.equal(result.withinFinancialYear, true);
  assert.equal(result.contractReachesTarget, true);
});

test("rejects invalid contract and financial-year ranges", () => {
  const invalidContract = projectContractMilestone({
    signOnDate: date(2026, 5, 1),
    signOffDate: date(2026, 4, 30),
    financialYearStart: fyStart,
    financialYearEnd: fyEnd,
    requiredDays: 1,
  });
  const invalidFinancialYear = projectContractMilestone({
    signOnDate: date(2026, 5, 1),
    signOffDate: date(2026, 6, 1),
    financialYearStart: fyEnd,
    financialYearEnd: fyStart,
    requiredDays: 1,
  });

  for (const result of [invalidContract, invalidFinancialYear]) {
    assert.equal(result.targetDate, null);
    assert.equal(result.withinFinancialYear, false);
    assert.equal(result.contractReachesTarget, false);
  }
});
