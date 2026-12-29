import { useCallback, useEffect, useState } from "react";
import { OverallStats, ProgressEvent, userProgressService } from "../services/userProgress";
import { UserProgress } from "../types/database";

export const useUserProgress = () => {
  const [userProgress, setUserProgress] = useState<UserProgress[]>([]);
  const [history, setHistory] = useState<ProgressEvent[]>([]);
  const [overallStats, setOverallStats] = useState<OverallStats>({
    totalTopics: 0,
    averageMastery: 0,
    topicsDue: 0,
    totalStudyTime: 0,
  });
  const [loading, setLoading] = useState(true);

  const refetch = useCallback(async () => {
    setUserProgress(await userProgressService.getUserProgress());
    setHistory(await userProgressService.getHistory());
    setOverallStats(await userProgressService.getOverallStats());
    setLoading(false);
  }, []);

  useEffect(() => {
    refetch();
  }, [refetch]);

  return { userProgress, history, overallStats, loading };
};
