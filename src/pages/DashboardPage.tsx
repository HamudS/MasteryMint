import React from "react";
import { CustomDashboard } from "../ui/components/CustomDashboard";
import { Loader } from "../ui/components/Loader";
import { useFlashcards } from "../hooks/useFlashcards";
import { useProfile } from "../hooks/useProfile";
import { useQuizzes } from "../hooks/useQuizzes";
import { useStudyModules } from "../hooks/useStudyModules";
import { useUserProgress } from "../hooks/useUserProgress";
import { studyStreak } from "../lib/localDb";
import { dailyService, mistakesService } from "../services/daily";
import { NavigationProps } from "../types";

const greeting = () => {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
};

const plural = (count: number, word: string) => `${count} ${word}${count === 1 ? "" : "s"}`;

export const DashboardPage: React.FC<NavigationProps> = ({ onNavigate }) => {
  const { name } = useProfile();
  const { studyModules, loading: modulesLoading } = useStudyModules();
  const { decks, loading: decksLoading } = useFlashcards();
  const { quizzes, loading: quizzesLoading } = useQuizzes();
  const { overallStats, loading: progressLoading } = useUserProgress();

  if (modulesLoading || decksLoading || quizzesLoading || progressLoading) {
    return (
      <div className="flex h-full w-full items-center justify-center bg-default-background">
        <Loader size="large" />
      </div>
    );
  }

  const module = studyModules.find((item) => item.status === "in-progress") ?? studyModules[0];
  const cardsDue = decks.reduce((sum, deck) => sum + deck.due, 0);
  const completed = studyModules.filter((item) => item.status === "completed").length;

  const quiz = quizzes.find((item) => !item.completed_at);

  const missed = mistakesService.due().length;
  const waiting = [missed > 0 && plural(missed, "missed question"), cardsDue > 0 && plural(cardsDue, "card")].filter(Boolean).join(" and ");
  const dailySummary = dailyService.doneToday()
    ? "Come back tomorrow to keep your streak, or practise more now."
    : waiting
    ? `A mix of all your topics. ${waiting} waiting.`
    : "A mix of questions from all your topics.";

  const openModule = () => {
    if (!module) {
      onNavigate?.("home");
      return;
    }
    sessionStorage.setItem("studyModuleId", module.id);
    onNavigate?.("study");
  };

  return (
    <div className="w-full">
      <CustomDashboard
        text={`${greeting()}${name ? `, ${name}` : ""}!`}
        text2="Ready to continue your learning journey?"
        text3={studyStreak().toString()}
        text4="Day Streak"
        text5={`${overallStats.averageMastery}%`}
        text6="Average Mastery"
        text7={cardsDue.toString()}
        text8="Cards Due"
        text9="Continue Learning"
        text10={module?.title ?? "No modules yet"}
        text11={module ? `${module.progress}% Complete` : "Make your first one"}
        text12={quiz ? quiz.title : "No quiz waiting"}
        text13={quiz ? `${quiz.questions.length} questions` : "Make a module to get one"}
        text14={dailyService.doneToday() ? "Daily session done" : "Five-minute daily session"}
        text15={dailySummary}
        text16="Your progress"
        text17={`${plural(completed, "module")} completed out of ${studyModules.length}`}
        onNavigateToStudy={openModule}
        onNavigateToQuiz={() => onNavigate?.("quizzes")}
        onNavigateToStudyModules={() => onNavigate?.("study-modules")}
        onNavigateToDaily={() => onNavigate?.("daily")}
      />
    </div>
  );
};
