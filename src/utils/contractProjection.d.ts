export interface ContractMilestoneProjectionInput {
  signOnDate: Date;
  signOffDate: Date;
  financialYearStart: Date;
  financialYearEnd: Date;
  requiredDays: number;
}

export interface ContractMilestoneProjectionResult {
  targetDate: Date | null;
  withinFinancialYear: boolean;
  contractReachesTarget: boolean;
}

export function projectContractMilestone(
  input: ContractMilestoneProjectionInput,
): ContractMilestoneProjectionResult;
