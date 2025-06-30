import { useState, useEffect, useCallback, useRef } from "react";
import { userProgressService } from "../services/userProgress";
import { UserProgress } from "../types/database";
import { useAuthContext } from "../contexts/AuthContext";

// Simple cache implementation
const progressCache = new Map();
const CACHE_DURATION = 2 * 60 * 1000; // 2 minutes

export const useUserProgress = () => {
  const { user } = useAuthContext();
  const [userProgress, setUserProgress] = useState<UserProgress[]>([]);
  const [overallStats, setOverallStats] = useState({
    totalTopics: 0,
    averageMastery: 0,
    topicsDue: 0,
    totalStudyTime: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const lastFetchTime = useRef<number>(0);
  const refreshIntervalRef = useRef<NodeJS.Timeout | null>(null);

  // Memoize the fetch function to prevent unnecessary re-renders
  const fetchUserProgress = useCallback(
    async (forceRefresh = false) => {
      const now = Date.now();
      const cacheKey = `user_progress_${user?.id}`;

      // Check cache first (unless force refresh)
      if (!forceRefresh && progressCache.has(cacheKey)) {
        const cached = progressCache.get(cacheKey);
        if (now - cached.timestamp < CACHE_DURATION) {
          setUserProgress(cached.progress);
          setOverallStats(cached.stats);
          setLoading(false);
          return;
        }
      }

      try {
        setLoading(true);

        // Batch the API calls more efficiently
        const [progress, stats] = await Promise.all([
          userProgressService.getUserProgress(),
          userProgressService.getOverallStats(),
        ]);

        // Cache the results
        progressCache.set(cacheKey, {
          progress,
          stats,
          timestamp: now,
        });

        setUserProgress(progress);
        setOverallStats(stats);
        setError(null);
        lastFetchTime.current = now;
      } catch (err) {
        console.error("Error fetching user progress:", err);
        setError("Failed to load progress data");
      } finally {
        setLoading(false);
      }
    },
    [user?.id]
  );

  useEffect(() => {
    fetchUserProgress();

    // Set up a more conservative refresh interval (10 minutes instead of 5)
    // and only if the tab is visible
    const setupRefreshInterval = () => {
      if (refreshIntervalRef.current) {
        clearInterval(refreshIntervalRef.current);
      }

      refreshIntervalRef.current = setInterval(() => {
        // Only refresh if document is visible and it's been more than 5 minutes since last fetch
        if (
          !document.hidden &&
          Date.now() - lastFetchTime.current > 5 * 60 * 1000
        ) {
          fetchUserProgress(true);
        }
      }, 10 * 60 * 1000); // 10 minutes
    };

    setupRefreshInterval();

    // Handle visibility change to pause/resume refresh when tab is not visible
    const handleVisibilityChange = () => {
      if (document.hidden) {
        if (refreshIntervalRef.current) {
          clearInterval(refreshIntervalRef.current);
          refreshIntervalRef.current = null;
        }
      } else {
        setupRefreshInterval();
        // Refresh data when tab becomes visible again (if it's been a while)
        if (Date.now() - lastFetchTime.current > 5 * 60 * 1000) {
          fetchUserProgress(true);
        }
      }
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      if (refreshIntervalRef.current) {
        clearInterval(refreshIntervalRef.current);
      }
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [fetchUserProgress]);

  const updateTopicProgress = async (topic: string, masteryLevel: number) => {
    if (!user?.id) {
      throw new Error("User not authenticated");
    }

    try {
      // Update local state optimistically
      setUserProgress((prev) => {
        const existing = prev.find((p) => p.topic === topic);
        if (existing) {
          return prev.map((p) =>
            p.topic === topic
              ? {
                  ...p,
                  mastery_level: masteryLevel,
                  last_reviewed: new Date().toISOString(),
                }
              : p
          );
        } else {
          // Create a temporary object for the new topic
          const newTopic: UserProgress = {
            id: `temp-${Date.now()}`,
            user_id: user.id,
            topic,
            mastery_level: masteryLevel,
            last_reviewed: new Date().toISOString(),
            next_review: new Date(
              Date.now() + 24 * 60 * 60 * 1000
            ).toISOString(),
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          };
          return [newTopic, ...prev];
        }
      });

      // Also update stats optimistically
      setOverallStats((prev) => {
        const newTotalTopics = userProgress.some((p) => p.topic === topic)
          ? prev.totalTopics
          : prev.totalTopics + 1;
        const newAvgMastery = Math.round(
          (prev.averageMastery * prev.totalTopics +
            masteryLevel -
            (userProgress.find((p) => p.topic === topic)?.mastery_level || 0)) /
            newTotalTopics
        );

        return {
          ...prev,
          totalTopics: newTotalTopics,
          averageMastery: newAvgMastery,
        };
      });

      // Then update in the database
      const updatedProgress = await userProgressService.updateTopicProgress(
        topic,
        masteryLevel,
        user.id
      );

      // Invalidate cache after update
      const cacheKey = `user_progress_${user.id}`;
      progressCache.delete(cacheKey);

      // Refresh stats after updating progress (but don't show loading)
      const stats = await userProgressService.getOverallStats();
      setOverallStats(stats);

      return updatedProgress;
    } catch (err) {
      console.error("Error updating topic progress:", err);
      // Revert optimistic update on error
      fetchUserProgress(true);
      throw err;
    }
  };

  const getTopicsDueForReview = useCallback(async () => {
    try {
      return await userProgressService.getTopicsDueForReview();
    } catch (err) {
      console.error("Error fetching topics due for review:", err);
      throw err;
    }
  }, []);

  const addStudyTime = useCallback(
    async (topic: string, minutes: number) => {
      try {
        // Update local storage first for immediate feedback
        const key = `study_time_${topic}`;
        const existingTime = parseInt(localStorage.getItem(key) || "0", 10);
        localStorage.setItem(key, (existingTime + minutes).toString());

        // Update local state optimistically
        setOverallStats((prev) => ({
          ...prev,
          totalStudyTime: prev.totalStudyTime + minutes,
        }));

        // Then update in the database
        await userProgressService.addStudyTime(topic, minutes);

        // Invalidate cache
        const cacheKey = `user_progress_${user?.id}`;
        progressCache.delete(cacheKey);
      } catch (err) {
        console.error("Error adding study time:", err);
      }
    },
    [user?.id]
  );

  return {
    userProgress,
    overallStats,
    loading,
    error,
    refetch: () => fetchUserProgress(true),
    updateTopicProgress,
    getTopicsDueForReview,
    addStudyTime,
  };
};
