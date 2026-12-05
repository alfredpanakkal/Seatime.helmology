export function projectContractMilestone({
  signOnDate,
  signOffDate,
  financialYearStart,
  financialYearEnd,
  requiredDays,
}) {
  const dates = [
    signOnDate,
    signOffDate,
    financialYearStart,
    financialYearEnd,
  ];

  if (
    dates.some((date) => !(date instanceof Date) || !Number.isFinite(date.getTime())) ||
    !Number.isInteger(requiredDays) ||
    requiredDays < 1
  ) {
    return {
      targetDate: null,
      withinFinancialYear: false,
      contractReachesTarget: false,
    };
  }

  if (signOnDate > signOffDate || financialYearStart > financialYearEnd) {
    return {
      targetDate: null,
      withinFinancialYear: false,
      contractReachesTarget: false,
    };
  }

  const projectionStart =
    signOnDate < financialYearStart
      ? new Date(financialYearStart)
      : new Date(signOnDate);

  if (projectionStart > financialYearEnd) {
    return {
      targetDate: null,
      withinFinancialYear: false,
      contractReachesTarget: false,
    };
  }

  // The sign-on day is day one, so add requiredDays - 1 calendar days.
  const targetDate = new Date(projectionStart);
  targetDate.setDate(targetDate.getDate() + requiredDays - 1);

  if (targetDate > financialYearEnd) {
    return {
      targetDate: null,
      withinFinancialYear: false,
      contractReachesTarget: false,
    };
  }

  return {
    targetDate,
    withinFinancialYear: true,
    contractReachesTarget: signOffDate >= targetDate,
  };
}
