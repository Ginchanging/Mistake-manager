import { problemService } from "./problem-service";

export const statsService = {
  getDashboardData() {
    return problemService.getDashboardData();
  },
  getStatistics(days?: 7 | 30) {
    return problemService.getStatistics(days);
  },
};

