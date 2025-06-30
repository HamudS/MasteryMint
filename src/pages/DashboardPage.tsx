import React, { useEffect, useState, useMemo, useCallback } from "react";
import { CustomDashboard } from "../ui/components/CustomDashboard";
import { NavigationProps } from "../types";
import { useStudyModules } from "../hooks/useStudyModules";
import { useFlashcards } from "../hooks/useFlashcards";
import { useUserProgress } from "../hooks/useUserProgress";
import { useAuthContext } from "../contexts/AuthContext";
import { Loader } from "../ui/components/Loader";
import { Alert } from "../ui/components/Alert";
import { AlertCircle } from "lucide-react";
import { Button } from "../ui/components/Button";
import { useAudioLessons } from "../hooks/useAudioLessons";
import { useQuizzes } from "../hooks/useQuizzes";
import { studyPageContentService } from "../services/studyPageContent";

interface DashboardPageProps extends NavigationProps {}

// Cache for expensive operations
const dashboardCache = new Map();

export const DashboardPage: React.FC<DashboardPageProps> = React.memo(
  ({ onNavigate }) => {
    const { user } = useAuthContext();
    const {
      studyModules,
      loading: modulesLoading,
      error: modulesError,
      refetch: refetchModules,
    } = useStudyModules();
    const { decks, loading: flashcardsLoading } = useFlashcards();
    const { overallStats, loading: progressLoading } = useUserProgress();
    const { audioLessons, loading: audioLoading } = useAudioLessons();
    const { quizzes, loading: quizzesLoading } = useQuizzes();

    const [currentModule, setCurrentModule] = useState<any>(null);
    const [currentAudioLesson, setCurrentAudioLesson] = useState<any>(null);
    const [studyStreak, setStudyStreak] = useState(0);
    const [isProcessing, setIsProcessing] = useState(false);
    const [error, setError] = useState<string | null>(null);

    // Memoize expensive calculations
    const processedData = useMemo(() => {
      if (modulesLoading || audioLoading) return null;

      const cacheKey = `dashboard_${user?.id}_${studyModules.length}_${audioLessons.length}_${decks.length}_${quizzes.length}`;

      if (dashboardCache.has(cacheKey)) {
        return dashboardCache.get(cacheKey);
      }

      // Find in-progress module or most recently updated
      const inProgressModule = studyModules.find(
        (module) => module.status === "in-progress"
      );
      const moduleToUse =
        inProgressModule ||
        (studyModules.length > 0
          ? studyModules.sort(
              (a, b) =>
                new Date(b.updated_at).getTime() -
                new Date(a.updated_at).getTime()
            )[0]
          : null);

      // Find current audio lesson
      const inProgressAudio = audioLessons.find(
        (lesson) => lesson.progress > 0 && lesson.progress < 100
      );
      const audioToUse =
        inProgressAudio || (audioLessons.length > 0 ? audioLessons[0] : null);

      // Calculate study streak (optimized)
      const streak = Math.min(
        Math.max(1, studyModules.length + decks.length + quizzes.length),
        30
      );

      const result = {
        currentModule: moduleToUse,
        currentAudioLesson: audioToUse,
        studyStreak: streak,
      };

      dashboardCache.set(cacheKey, result);
      return result;
    }, [
      studyModules,
      audioLessons,
      decks.length,
      quizzes.length,
      modulesLoading,
      audioLoading,
      user?.id,
    ]);

    // Load additional content only when needed
    const loadAdditionalContent = useCallback(async () => {
      if (!processedData?.currentModule || isProcessing) return;

      setIsProcessing(true);
      try {
        // Check if this module has audio content
        const pageContent = await studyPageContentService.getStudyPageContent(
          processedData.currentModule.id
        );
        if (pageContent && pageContent.audio && pageContent.audio.transcript) {
          setCurrentAudioLesson({
            id: processedData.currentModule.id,
            title: `${processedData.currentModule.title} Audio`,
            progress: processedData.currentModule.progress,
          });
        } else {
          setCurrentAudioLesson(processedData.currentAudioLesson);
        }
      } catch (err) {
        console.error("Error loading additional content:", err);
        setCurrentAudioLesson(processedData.currentAudioLesson);
      } finally {
        setIsProcessing(false);
      }
    }, [processedData, isProcessing]);

    // Update state when processed data changes
    useEffect(() => {
      if (processedData) {
        setCurrentModule(processedData.currentModule);
        setStudyStreak(processedData.studyStreak);

        // Load additional content asynchronously
        loadAdditionalContent();
      }
    }, [processedData, loadAdditionalContent]);

    const handleNavigateToStudyModule = useCallback(
      (moduleId: string | undefined) => {
        if (onNavigate && moduleId) {
          sessionStorage.setItem("studyModuleId", moduleId);
          onNavigate("study");
        }
      },
      [onNavigate]
    );

    const handleNavigateToFlashcards = useCallback(() => {
      if (onNavigate) {
        onNavigate("flashcards");
      }
    }, [onNavigate]);

    // Memoized user display name
    const userDisplayName = useMemo(() => {
      if (!user) return "Student";
      return (
        user.user_metadata?.display_name ||
        user.email?.split("@")[0] ||
        "Student"
      );
    }, [user]);

    // Memoized time of day greeting
    const timeOfDayGreeting = useMemo(() => {
      const hour = new Date().getHours();
      if (hour < 12) return "Good morning";
      if (hour < 18) return "Good afternoon";
      return "Good evening";
    }, []);

    // Check loading states
    const loading = modulesLoading || flashcardsLoading || progressLoading;
    const combinedError = modulesError || error;

    if (loading) {
      return (
        <div className="flex h-full w-full items-center justify-center bg-default-background">
          <div className="flex flex-col items-center gap-4">
            <Loader size="large" />
            <span className="text-body font-body text-subtext-color">
              Loading your dashboard...
            </span>
          </div>
        </div>
      );
    }

    if (combinedError) {
      return (
        <div className="container max-w-none flex w-full grow shrink-0 basis-0 flex-col items-start gap-6 md:gap-8 bg-default-background py-6 md:py-12 px-4 md:px-8">
          <Alert
            variant="error"
            icon={<AlertCircle />}
            title="Error Loading Dashboard"
            description={combinedError}
            actions={
              <Button variant="neutral-secondary" onClick={refetchModules}>
                Retry
              </Button>
            }
          />
        </div>
      );
    }

    return (
      <div className="w-full">
        <CustomDashboard
          text={`${timeOfDayGreeting}, ${userDisplayName}!`}
          text2="Ready to continue your learning journey?"
          text3={studyStreak.toString()}
          text4="Study Streak"
          text5={overallStats.averageMastery.toString()}
          text6="Mastery Score"
          text7={overallStats.topicsDue.toString()}
          text8="Due Today"
          text9="Continue Learning"
          text10={currentModule?.title || "No modules yet"}
          text11={
            currentModule
              ? `${currentModule.progress}% Complete`
              : "Start learning"
          }
          text12={currentAudioLesson?.title || "Audio: Getting Started"}
          text13={
            currentAudioLesson
              ? `${currentAudioLesson.progress}% Complete`
              : "0% Complete"
          }
          text14="Daily Review Session"
          text15={`You have ${overallStats.topicsDue} ${
            overallStats.topicsDue === 1 ? "item" : "items"
          } due for review`}
          text16="Great Progress!"
          text17={`You've completed ${
            studyModules.filter((m) => m.status === "completed").length
          } modules`}
          onNavigateToStudy={() =>
            handleNavigateToStudyModule(currentModule?.id)
          }
          onNavigateToStudyModules={() => onNavigate?.("study-modules")}
          onNavigateToFlashcards={handleNavigateToFlashcards}
        />
      </div>
    );
  }
);