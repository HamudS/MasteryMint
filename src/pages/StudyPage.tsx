import React, { useState, useEffect, lazy, Suspense } from "react";
import { Breadcrumbs } from "../ui/components/Breadcrumbs";
import { IconWithBackground } from "../ui/components/IconWithBackground";
import { Badge } from "../ui/components/Badge";
import { FeatherFileText } from "@subframe/core";
import { Button } from "../ui/components/Button";
import { FeatherCheck } from "@subframe/core";
import { Progress } from "../ui/components/Progress";
import { Tabs } from "../ui/components/Tabs";
import { FeatherNetwork } from "@subframe/core";
import { FeatherLayers } from "@subframe/core";
import { FeatherHelpCircle } from "@subframe/core";
import { FeatherHeadphones } from "@subframe/core";
import { FeatherCalendar } from "@subframe/core";
import { FeatherBookOpen } from "@subframe/core";
import { FeatherList } from "@subframe/core";
import { FeatherSun } from "@subframe/core";
import { FeatherArrowLeft } from "@subframe/core";
import { FeatherArrowRight } from "@subframe/core";
import { ToggleGroup } from "../ui/components/ToggleGroup";
import { IconButton } from "../ui/components/IconButton";
import { FeatherMaximize2 } from "@subframe/core";
import { FeatherMinimize2 } from "@subframe/core";
import { FeatherRefreshCw } from "@subframe/core";
import { FeatherX } from "@subframe/core";
import { FeatherAlertCircle } from "@subframe/core";
import { CheckboxCard } from "../ui/components/CheckboxCard";
import { FeatherPause } from "@subframe/core";
import { FeatherPlay } from "@subframe/core";
import { FeatherRewind } from "@subframe/core";
import { FeatherFastForward } from "@subframe/core";
import { FeatherChevronDown, FeatherChevronUp } from "@subframe/core";
import { FeatherTrendingUp } from "@subframe/core";
import { FeatherTarget } from "@subframe/core";
import { FeatherCalendarCheck } from "@subframe/core";
import { FeatherChevronLeft } from "@subframe/core";
import { FeatherChevronRight } from "@subframe/core";
import { Loader } from "../ui/components/Loader";
import { NavigationProps } from "../types";
import { useStudyModules } from "../hooks/useStudyModules";
import { useStudyPageContent } from "../hooks/useStudyPageContent";
import { flashcardsService } from "../services/flashcards";
import { quizzesService } from "../services/quizzes";
import { userProgressService } from "../services/userProgress";
import { useAudioPlayer } from "../contexts/AudioContext";

const MermaidDiagram = lazy(() =>
  import("../components/MermaidDiagram").then((module) => ({
    default: module.MermaidDiagram,
  }))
);

const TABS = ["summary", "diagrams", "flashcards", "quiz", "audio", "review"];

const formatTime = (timeInSeconds: number) => {
  if (isNaN(timeInSeconds) || timeInSeconds < 0) return "00:00";
  const minutes = Math.floor(timeInSeconds / 60);
  const seconds = Math.floor(timeInSeconds % 60);
  return `${minutes.toString().padStart(2, "0")}:${seconds
    .toString()
    .padStart(2, "0")}`;
};

export const StudyPage: React.FC<NavigationProps> = ({ onNavigate }) => {
  const [activeTab, setActiveTab] = useState(() => {
    const tab = sessionStorage.getItem("studyTab");
    sessionStorage.removeItem("studyTab");
    return tab && TABS.includes(tab) ? tab : "summary";
  });
  const [diagramView, setDiagramView] = useState("mindMap");
  const [moduleId, setModuleId] = useState(() => sessionStorage.getItem("studyModuleId"));

  const [isDiagramsFullscreen, setIsDiagramsFullscreen] = useState(false);
  const [isFlashcardsFullscreen, setIsFlashcardsFullscreen] = useState(false);
  const [isQuizFullscreen, setIsQuizFullscreen] = useState(false);
  const [isAudioFullscreen, setIsAudioFullscreen] = useState(false);

  const [currentCard, setCurrentCard] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [isFlipping, setIsFlipping] = useState(false);

  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [selectedAnswers, setSelectedAnswers] = useState<boolean[]>([
    false,
    false,
    false,
    false,
  ]);
  const [showAnswer, setShowAnswer] = useState(false);
  const [quizAnswers, setQuizAnswers] = useState<number[]>([]);
  const [quizStart] = useState(() => Date.now());

  const [isTranscriptExpanded, setIsTranscriptExpanded] = useState(false);
  const audioPlayer = useAudioPlayer();

  const { studyModules, loading: modulesLoading, updateProgress } = useStudyModules();
  const { pageContent, loading: contentLoading } = useStudyPageContent(moduleId || undefined);
  const module = studyModules.find((item) => item.id === moduleId);
  const topic = module?.title ?? "";
  const progress = module?.progress ?? 0;
  const isCompleted = module?.status === "completed";
  const reviewDates = isCompleted
    ? [1, 7, 30].map((days) => {
        const date = new Date(module.updated_at);
        date.setDate(date.getDate() + days);
        return date;
      })
    : [];

  // Arriving from the tracker: open the module with that title
  useEffect(() => {
    const wanted = sessionStorage.getItem("studyTopic");
    if (!wanted || modulesLoading) return;
    sessionStorage.removeItem("studyTopic");
    const match = studyModules.find((item) => item.title === wanted);
    if (match) sessionStorage.setItem("studyModuleId", match.id);
    setModuleId(match?.id ?? null);
  }, [studyModules, modulesLoading]);

  // Count time spent on this module
  useEffect(() => {
    if (!topic) return;
    const startTime = Date.now();
    return () => {
      const minutes = Math.round((Date.now() - startTime) / 60000);
      if (minutes >= 1) userProgressService.addStudyTime(topic, minutes);
    };
  }, [topic]);

  // Opening a later tab moves the module forward
  useEffect(() => {
    if (!moduleId || !topic) return;
    const reached = { summary: 20, diagrams: 40, flashcards: 60, quiz: 80, audio: 90, review: 95 }[activeTab] ?? 0;
    if (reached > progress) updateProgress(moduleId, reached);
  }, [activeTab, moduleId, topic, progress, updateProgress]);

  const handleMarkComplete = () => {
    if (moduleId) updateProgress(moduleId, 100);
  };

  const handlePrevious = () => {
    const currentIndex = TABS.indexOf(activeTab);
    if (currentIndex > 0) {
      setActiveTab(TABS[currentIndex - 1]);
    }
  };

  const handleNext = () => {
    const currentIndex = TABS.indexOf(activeTab);
    if (currentIndex < TABS.length - 1) {
      setActiveTab(TABS[currentIndex + 1]);
    }
  };

  const handleBreadcrumbClick = () => {
    if (onNavigate) {
      onNavigate("study-modules");
    }
  };

  const handleDiagramsFullscreenToggle = () =>
    setIsDiagramsFullscreen(!isDiagramsFullscreen);
  const handleFlashcardsFullscreenToggle = () =>
    setIsFlashcardsFullscreen(!isFlashcardsFullscreen);
  const handleQuizFullscreenToggle = () =>
    setIsQuizFullscreen(!isQuizFullscreen);
  const handleAudioFullscreenToggle = () =>
    setIsAudioFullscreen(!isAudioFullscreen);

  const handleFlipCard = () => {
    setIsFlipping(true);
    setTimeout(() => {
      setIsFlipped(!isFlipped);
      setIsFlipping(false);
    }, 150);
  };

  const handleCardResponse = (response: "forgot" | "hard" | "easy") => {
    flashcardsService.reviewCard(`${moduleId}-card-${currentCard}`, { forgot: 0, hard: 2, easy: 4 }[response]);
    if (
      pageContent?.flashcards &&
      currentCard < pageContent.flashcards.length - 1
    ) {
      setCurrentCard(currentCard + 1);
      setIsFlipped(false);
    }
  };

  const handlePreviousCard = () => {
    if (currentCard > 0) {
      setCurrentCard(currentCard - 1);
      setIsFlipped(false);
    }
  };

  const handleNextCard = () => {
    if (
      pageContent?.flashcards &&
      currentCard < pageContent.flashcards.length - 1
    ) {
      setCurrentCard(currentCard + 1);
      setIsFlipped(false);
    }
  };

  const handleAnswerSelect = (index: number) => {
    const newAnswers = [...selectedAnswers];
    newAnswers.fill(false);
    newAnswers[index] = true;
    setSelectedAnswers(newAnswers);
  };

  const handleSubmitAnswer = () => {
    setShowAnswer(true);
    const questions = pageContent?.quiz.questions ?? [];
    const answers = [...quizAnswers];
    answers[currentQuestion] = selectedAnswers.findIndex((answer) => answer);
    setQuizAnswers(answers);
    const answered = questions.every((_, index) => answers[index] !== undefined);
    if (answered && moduleId) {
      quizzesService.saveResult({ id: moduleId, title: topic }, answers, questions, Math.round((Date.now() - quizStart) / 1000));
    }
  };

  // Show a question the way it was left
  const openQuestion = (index: number) => {
    setCurrentQuestion(index);
    setSelectedAnswers([0, 1, 2, 3].map((option) => quizAnswers[index] === option));
    setShowAnswer(quizAnswers[index] !== undefined);
  };

  const handleRestartQuiz = () => {
    setQuizAnswers([]);
    setCurrentQuestion(0);
    setSelectedAnswers([false, false, false, false]);
    setShowAnswer(false);
  };

  const handlePreviousQuestion = () => {
    if (currentQuestion > 0) {
      openQuestion(currentQuestion - 1);
    }
  };

  const handleNextQuestion = () => {
    if (
      pageContent?.quiz?.questions &&
      currentQuestion < pageContent.quiz.questions.length - 1
    ) {
      openQuestion(currentQuestion + 1);
    }
  };

  const handlePlayPause = () => {
    if (audioPlayer.currentTrack?.id === moduleId) {
      if (audioPlayer.isPlaying) audioPlayer.pause();
      else audioPlayer.resume();
      return;
    }
    if (moduleId && pageContent) audioPlayer.play({ id: moduleId, text: pageContent.audio.transcript, title: topic });
  };

  const handleSpeedChange = () => {
    const speeds = [1, 1.25, 1.5, 2, 0.75];
    audioPlayer.setRate(speeds[(speeds.indexOf(audioPlayer.rate) + 1) % speeds.length]);
  };

  const handleToggleTranscript = () =>
    setIsTranscriptExpanded(!isTranscriptExpanded);

  if (contentLoading || modulesLoading) {
    return (
      <div className="flex h-full w-full items-center justify-center bg-default-background">
        <div className="flex flex-col items-center gap-4">
          <Loader size="large" />
          <span className="text-body font-body text-subtext-color">
            Loading study content...
          </span>
        </div>
      </div>
    );
  }

  if (!module || !pageContent) {
    return (
      <div className="flex h-full w-full flex-col items-center justify-center gap-4 bg-default-background px-4 text-center">
        <IconWithBackground size="large" icon={<FeatherBookOpen />} />
        <span className="text-heading-3 font-heading-3 text-default-font">Choose a module to study</span>
        <Button onClick={() => onNavigate?.("study-modules")}>Open Study Modules</Button>
      </div>
    );
  }

  const renderSummaryContent = () => (
    <div className="flex w-full grow shrink-0 basis-0 flex-col items-start gap-6">
      <div className="flex w-full flex-col items-start gap-6 rounded-md border border-solid border-neutral-border bg-neutral-50 px-4 md:px-8 py-6 md:py-8">
        <div className="flex w-full items-start gap-4 flex-col sm:flex-row">
          <IconWithBackground
            size="large"
            icon={<FeatherBookOpen />}
            className="self-start"
          />
          <div className="flex flex-col items-start gap-2 text-left">
            <span className="text-heading-3 font-heading-3 text-default-font">
              Summary
            </span>
            <span className="text-body font-body text-default-font">
              {pageContent.summary.simpleExplanation}
            </span>
          </div>
        </div>
        <div className="flex w-full flex-col items-start gap-4">
          <div className="flex w-full items-start gap-4 flex-col sm:flex-row">
            <IconWithBackground
              variant="success"
              size="large"
              icon={<FeatherList />}
              className="self-start"
            />
            <span className="text-heading-3 font-heading-3 text-default-font text-left">
              Key Points
            </span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 w-full">
            {pageContent.summary.keyPoints.map((point) => (
              <div
                key={point.title}
                className="flex flex-col items-start gap-2 rounded-md border border-solid border-neutral-border bg-default-background px-4 md:px-6 py-4 md:py-6"
              >
                <span className="text-body-bold font-body-bold text-default-font">{point.title}</span>
                <span className="text-body font-body text-default-font">{point.description}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );

  const renderDiagramsContent = () => {
    return (
      <div className="flex w-full grow shrink-0 basis-0 flex-col items-start gap-6">
        <div
          className={`flex w-full flex-col items-start gap-6 rounded-md border border-solid border-neutral-border bg-neutral-50 px-4 md:px-8 py-6 md:py-8 ${
            isDiagramsFullscreen
              ? "fixed inset-0 z-50 h-screen w-screen rounded-none"
              : "min-h-[400px]"
          }`}
        >
          <div className="flex w-full items-center justify-between flex-col lg:flex-row gap-4">
            <ToggleGroup value={diagramView} onValueChange={setDiagramView}>
              <ToggleGroup.Item icon={<FeatherNetwork />} value="mindMap">
                Mind Map
              </ToggleGroup.Item>
              <ToggleGroup.Item icon={<FeatherArrowRight />} value="linearFlow">
                Outline
              </ToggleGroup.Item>
            </ToggleGroup>
            <div className="flex items-center gap-2">
              <IconButton
                variant="neutral-secondary"
                icon={
                  isDiagramsFullscreen ? (
                    <FeatherMinimize2 />
                  ) : (
                    <FeatherMaximize2 />
                  )
                }
                onClick={handleDiagramsFullscreenToggle}
              />
            </div>
          </div>
          {/* <-- MODIFICATION: Add overflow-auto and flex-1 to the diagram container --> */}
          <div className="flex w-full flex-col items-start gap-4 h-full flex-1 overflow-auto">
            <div
              className={`w-full flex justify-center h-full min-h-[300px] px-8`}
            >
              <Suspense fallback={<Loader size="large" />}>
                <MermaidDiagram
                  scale={1}
                  chart={
                    diagramView === "mindMap" ? pageContent.diagrams.mindMap : pageContent.diagrams.linearFlow
                  }
                />
              </Suspense>
            </div>
          </div>
        </div>
      </div>
    );
  };

  const renderFlashcardsContent = () => {
    const flashcards = pageContent?.flashcards || [];
    const totalCards = flashcards.length;
    if (totalCards === 0) {
      return (
        <div className="flex w-full items-center justify-center py-12">
          <div className="flex flex-col items-center gap-4 text-center">
            <IconWithBackground size="large" icon={<FeatherLayers />} />
            <span className="text-heading-3 font-heading-3 text-default-font">
              No Flashcards Available
            </span>
            <span className="text-body font-body text-subtext-color">
              This study module doesn't have any flashcards yet.
            </span>
          </div>
        </div>
      );
    }
    return (
      <div
        className={`flex w-full grow shrink-0 basis-0 flex-col items-center gap-6 px-4 md:px-8 ${
          isFlashcardsFullscreen
            ? "fixed inset-0 z-50 bg-default-background justify-center overflow-y-auto"
            : ""
        }`}
      >
        <div className="flex w-full max-w-[576px] flex-col items-center gap-8 rounded-md border border-solid border-neutral-border bg-neutral-50 px-4 md:px-8 py-6 md:py-8 overflow-auto">
          <div className="flex w-full items-center justify-between">
            <Badge variant="neutral" icon={<FeatherLayers />}>
              Card {currentCard + 1} of {totalCards}
            </Badge>
            <IconButton
              variant="neutral-secondary"
              icon={
                isFlashcardsFullscreen ? (
                  <FeatherMinimize2 />
                ) : (
                  <FeatherMaximize2 />
                )
              }
              onClick={handleFlashcardsFullscreenToggle}
            />
          </div>
          <div
            className={`flex w-full flex-col items-center gap-6 rounded-lg border border-solid border-neutral-border px-4 md:px-8 py-8 md:py-12 transition-transform duration-300 ${
              isFlipping ? "scale-95" : "scale-100"
            } ${
              isFlipped
                ? "bg-brand-50 border-brand-200"
                : "bg-default-background border-neutral-border"
            }`}
            style={{
              transformStyle: "preserve-3d",
              transform: isFlipping ? "rotateY(90deg)" : "rotateY(0deg)",
            }}
          >
            <IconWithBackground size="large" icon={<FeatherSun />} />
            <span className="text-heading-3 font-heading-3 text-default-font text-center">
              {isFlipped
                ? flashcards[currentCard]?.back
                : flashcards[currentCard]?.front}
            </span>
            <Button
              variant="neutral-secondary"
              icon={<FeatherRefreshCw />}
              onClick={handleFlipCard}
              disabled={isFlipping}
            >
              Flip Card
            </Button>
          </div>
          <div className="flex w-full items-center justify-between">
            <Button
              variant="neutral-secondary"
              icon={<FeatherChevronLeft />}
              onClick={handlePreviousCard}
              disabled={currentCard === 0}
              className="flex-1 sm:flex-none"
            >
              Previous Card
            </Button>
            <Button
              variant="neutral-secondary"
              icon={<FeatherChevronRight />}
              onClick={handleNextCard}
              disabled={currentCard === totalCards - 1}
              className="flex-1 sm:flex-none"
            >
              Next Card
            </Button>
          </div>
          {isFlipped && (
            <div className="flex items-center gap-4 flex-wrap justify-center">
              <Button
                variant="destructive-primary"
                icon={<FeatherX />}
                onClick={() => handleCardResponse("forgot")}
                className="flex-1 sm:flex-none"
              >
                Forgot
              </Button>
              <Button
                icon={<FeatherAlertCircle />}
                onClick={() => handleCardResponse("hard")}
                className="flex-1 sm:flex-none"
              >
                Hard
              </Button>
              <Button
                icon={<FeatherCheck />}
                onClick={() => handleCardResponse("easy")}
                className="flex-1 sm:flex-none"
              >
                Easy
              </Button>
            </div>
          )}
        </div>
      </div>
    );
  };

  const renderQuizContent = () => {
    const questions = pageContent?.quiz?.questions || [];
    const totalQuestions = questions.length;
    if (totalQuestions === 0) {
      return (
        <div className="flex w-full items-center justify-center py-12">
          <div className="flex flex-col items-center gap-4 text-center">
            <IconWithBackground size="large" icon={<FeatherHelpCircle />} />
            <span className="text-heading-3 font-heading-3 text-default-font">
              No Quiz Available
            </span>
            <span className="text-body font-body text-subtext-color">
              This study module doesn't have a quiz yet.
            </span>
          </div>
        </div>
      );
    }
    const currentQuizData = questions[currentQuestion];
    const quizDone = questions.every((_, index) => quizAnswers[index] !== undefined);
    const quizScore = questions.filter((question, index) => quizAnswers[index] === question.correctAnswer).length;
    return (
      <div
        className={`flex w-full grow shrink-0 basis-0 flex-col items-center gap-6 px-4 md:px-8 ${
          isQuizFullscreen
            ? "fixed inset-0 z-50 bg-default-background justify-center"
            : ""
        }`}
      >
        <div className="flex w-full max-w-[576px] flex-col items-center gap-8 rounded-md border border-solid border-neutral-border bg-neutral-50 px-4 md:px-8 py-6 md:py-8">
          <div className="flex w-full items-center justify-between">
            <Badge variant="neutral" icon={<FeatherHelpCircle />}>
              Question {currentQuestion + 1} of {totalQuestions}
            </Badge>
            <IconButton
              variant="neutral-secondary"
              icon={
                isQuizFullscreen ? <FeatherMinimize2 /> : <FeatherMaximize2 />
              }
              onClick={handleQuizFullscreenToggle}
            />
          </div>
          <div className="flex w-full flex-col items-start gap-8">
            <div className="flex w-full items-start gap-4 flex-col sm:flex-row">
              <IconWithBackground
                size="large"
                icon={<FeatherSun />}
                className="self-start"
              />
              <span className="text-heading-3 font-heading-3 text-default-font text-left">
                {currentQuizData.question}
              </span>
            </div>
            <div className="flex w-full flex-col items-start gap-4">
              {currentQuizData.options.map((option: string, index: number) => (
                <CheckboxCard
                  key={index}
                  checked={selectedAnswers[index]}
                  onCheckedChange={() => {
                    if (!showAnswer) handleAnswerSelect(index);
                  }}
                >
                  <span className="text-body-bold font-body-bold text-default-font">
                    {option}
                  </span>
                </CheckboxCard>
              ))}
            </div>
            <div className="flex w-full flex-col items-start gap-4">
              {!showAnswer && (
                <Button
                  icon={<FeatherCheck />}
                  onClick={handleSubmitAnswer}
                  disabled={!selectedAnswers.some((answer) => answer)}
                  className="w-full sm:w-auto"
                >
                  Submit Answer
                </Button>
              )}
              {showAnswer && (
                <div
                  className={`flex w-full items-start gap-4 rounded-md border border-solid px-4 py-4 flex-col sm:flex-row ${
                    selectedAnswers[currentQuizData.correctAnswer]
                      ? "border-success-600 bg-success-50"
                      : "border-error-600 bg-error-50"
                  }`}
                >
                  {" "}
                  <IconWithBackground
                    variant={
                      selectedAnswers[currentQuizData.correctAnswer]
                        ? "success"
                        : "error"
                    }
                    icon={selectedAnswers[currentQuizData.correctAnswer] ? <FeatherCheck /> : <FeatherX />}
                    className="self-start"
                  />{" "}
                  <div className="flex flex-col items-start gap-2 text-left">
                    {" "}
                    <span
                      className={`text-body-bold font-body-bold ${
                        selectedAnswers[currentQuizData.correctAnswer]
                          ? "text-success-700"
                          : "text-error-700"
                      }`}
                    >
                      {selectedAnswers[currentQuizData.correctAnswer]
                        ? "Correct!"
                        : "Incorrect"}
                    </span>{" "}
                    <span
                      className={`text-body font-body ${
                        selectedAnswers[currentQuizData.correctAnswer]
                          ? "text-success-700"
                          : "text-error-700"
                      }`}
                    >
                      {selectedAnswers[currentQuizData.correctAnswer]
                        ? `Great job! ${
                            currentQuizData.options[
                              currentQuizData.correctAnswer
                            ]
                          } is the correct answer.`
                        : `The correct answer is: ${
                            currentQuizData.options[
                              currentQuizData.correctAnswer
                            ]
                          }`}
                    </span>{" "}
                  </div>{" "}
                </div>
              )}
            </div>
            {quizDone && (
              <div className="flex w-full flex-wrap items-center justify-between gap-4 rounded-md bg-brand-50 px-4 py-4">
                <span className="text-body-bold font-body-bold text-default-font">
                  You got {quizScore} of {totalQuestions} right
                </span>
                <Button variant="brand-secondary" icon={<FeatherRefreshCw />} onClick={handleRestartQuiz}>
                  Try again
                </Button>
              </div>
            )}
            <div className="flex w-full items-center justify-between">
              <Button
                variant="neutral-secondary"
                icon={<FeatherChevronLeft />}
                onClick={handlePreviousQuestion}
                disabled={currentQuestion === 0}
                className="flex-1 sm:flex-none"
              >
                Previous Question
              </Button>
              <Button
                variant="neutral-secondary"
                icon={<FeatherChevronRight />}
                onClick={handleNextQuestion}
                disabled={currentQuestion === totalQuestions - 1}
                className="flex-1 sm:flex-none"
              >
                Next Question
              </Button>
            </div>
          </div>
        </div>
      </div>
    );
  };

  const renderAudioContent = () => {
    if (!pageContent?.audio) {
      return (
        <div className="flex w-full items-center justify-center py-12">
          <div className="flex flex-col items-center gap-4 text-center">
            <IconWithBackground size="large" icon={<FeatherHeadphones />} />
            <span className="text-heading-3 font-heading-3 text-default-font">
              No Audio Available
            </span>
            <span className="text-body font-body text-subtext-color">
              This study module doesn't have audio content yet.
            </span>
          </div>
        </div>
      );
    }

    const isThisModulePlaying =
      audioPlayer.currentTrack?.id === moduleId && audioPlayer.isPlaying;
    const isThisModuleActive = audioPlayer.currentTrack?.id === moduleId;
    const progressPercent = isThisModuleActive
      ? (audioPlayer.currentTime / Math.max(audioPlayer.duration, 1)) * 100
      : 0;

    return (
      <div
        className={`flex w-full grow shrink-0 basis-0 flex-col items-center gap-6 px-4 md:px-8 ${
          isAudioFullscreen
            ? "fixed inset-0 z-50 bg-default-background justify-center"
            : ""
        }`}
      >
        <div className="flex w-full max-w-[576px] flex-col items-center gap-8 rounded-md border border-solid border-neutral-border bg-neutral-50 px-4 md:px-8 py-6 md:py-8">
          <div className="flex w-full items-center justify-between flex-col sm:flex-row gap-4">
            <div className="flex items-center gap-2">
              <IconWithBackground icon={<FeatherHeadphones />} />
              <span className="text-heading-2 font-heading-2 text-default-font">
                Audio Explanation
              </span>
            </div>
            <div className="flex items-center gap-2">
              <IconButton
                variant="neutral-secondary"
                icon={
                  isAudioFullscreen ? (
                    <FeatherMinimize2 />
                  ) : (
                    <FeatherMaximize2 />
                  )
                }
                onClick={handleAudioFullscreenToggle}
              />
            </div>
          </div>
          <div className="flex w-full flex-col items-start gap-6">
            <div className="flex w-full items-center gap-4 rounded-md border border-solid border-neutral-border bg-default-background px-4 md:px-6 py-4 md:py-6 shadow-sm flex-col lg:flex-row">
              <div className="flex items-center gap-1">
                <IconButton
                  size="small"
                  icon={
                    isThisModulePlaying ? (
                      <FeatherPause />
                    ) : (
                      <FeatherPlay />
                    )
                  }
                  onClick={handlePlayPause}
                  disabled={!audioPlayer.supported}
                  aria-label={isThisModulePlaying ? "Pause" : "Play"}
                />
                <IconButton
                  size="small"
                  icon={<FeatherRewind />}
                  aria-label="Back 10 seconds"
                  disabled={!isThisModuleActive}
                  onClick={() =>
                    audioPlayer.seek(Math.max(audioPlayer.currentTime - 10, 0))
                  }
                />
                <IconButton
                  size="small"
                  icon={<FeatherFastForward />}
                  aria-label="Forward 10 seconds"
                  disabled={!isThisModuleActive}
                  onClick={() =>
                    audioPlayer.seek(
                      Math.min(
                        audioPlayer.currentTime + 10,
                        audioPlayer.duration
                      )
                    )
                  }
                />
              </div>
              <div className="flex grow shrink-0 basis-0 items-center gap-2 w-full lg:w-auto">
                <span className="text-caption-bold font-caption-bold text-subtext-color">
                  {isThisModuleActive
                    ? formatTime(audioPlayer.currentTime)
                    : "00:00"}
                </span>
                <Progress
                  value={isThisModuleActive ? progressPercent : 0}
                  className="flex-1"
                />
                <span className="text-caption-bold font-caption-bold text-subtext-color">
                  {isThisModuleActive
                    ? formatTime(audioPlayer.duration)
                    : formatTime(pageContent.audio.duration)}
                </span>
              </div>
              <div className="flex items-center justify-end gap-1">
                <Button
                  variant="neutral-tertiary"
                  size="small"
                  onClick={handleSpeedChange}
                >
                  {audioPlayer.rate}x
                </Button>
              </div>
            </div>
            {!audioPlayer.supported && (
              <span className="text-body font-body text-subtext-color">
                This browser can’t read aloud. Try Chrome, Edge or Safari, or read the transcript below.
              </span>
            )}
            <div className="flex w-full flex-col items-start gap-4 rounded-md border border-solid border-neutral-border bg-default-background px-4 md:px-6 py-4 md:py-6">
              <span className="text-body-bold font-body-bold text-default-font">
                {isTranscriptExpanded
                  ? "Full Transcript"
                  : "Transcript Preview"}
              </span>
              <span className="whitespace-pre-line text-body font-body text-default-font">
                {isTranscriptExpanded
                  ? pageContent.audio.transcript
                  : `${pageContent.audio.transcript.substring(0, 200)}...`}
              </span>
              <Button
                variant="neutral-secondary"
                size="small"
                icon={
                  isTranscriptExpanded ? (
                    <FeatherChevronUp />
                  ) : (
                    <FeatherChevronDown />
                  )
                }
                onClick={handleToggleTranscript}
              >
                {isTranscriptExpanded
                  ? "Hide Full Transcript"
                  : "Show Full Transcript"}
              </Button>
            </div>
          </div>
        </div>
      </div>
    );
  };

  // src/pages/StudyPage.tsx

  const renderReviewPlanContent = () => (
    <div className="flex w-full grow shrink-0 basis-0 flex-col items-center gap-6 px-4 md:px-8">
      <div className="flex w-full max-w-[768px] flex-col items-start gap-8 rounded-md border border-solid border-neutral-border bg-neutral-50 px-4 md:px-8 py-6 md:py-8">
        <div className="flex w-full items-start justify-between flex-col lg:flex-row gap-4">
          <div className="flex items-center gap-4 flex-col sm:flex-row text-left">
            <IconWithBackground size="large" icon={<FeatherTrendingUp />} />
            <span className="text-heading-2 font-heading-2 text-default-font">
              Your Learning Progress
            </span>
          </div>
          <Badge variant="success" icon={<FeatherTarget />}>
            {progress}% studied
          </Badge>
        </div>
        <div className="flex w-full flex-col items-start gap-6">
          <div className="flex w-full flex-col items-start gap-2">
            <span className="text-body-bold font-body-bold text-default-font">
              Module progress
            </span>
            <Progress value={progress} />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 w-full">
            <div className="flex flex-col items-start gap-4 rounded-md border border-solid border-neutral-border bg-default-background px-4 md:px-6 py-4 md:py-6">
              <div className="flex w-full items-start gap-4 flex-col sm:flex-row text-left">
                <IconWithBackground
                  icon={<FeatherCalendar />}
                  className="self-start"
                />
                <span className="text-body-bold font-body-bold text-default-font">
                  Next Review:{" "}
                  {reviewDates.length > 0
                    ? reviewDates[0].toLocaleDateString("en-US", {
                        weekday: "long",
                      })
                    : "after you mark it complete"}
                </span>
              </div>
            </div>
          </div>
        </div>
        <div className="flex w-full flex-col items-start gap-4">
          <span className="text-heading-3 font-heading-3 text-default-font">
            Upcoming Reviews
          </span>
          <div className="flex w-full flex-col items-start rounded-md border border-solid border-neutral-border bg-default-background">
            {/* <-- MODIFICATION: Dynamically render review dates --> */}
            {reviewDates.length > 0 ? (
              reviewDates.map((date, index) => {
                const reviewLabels = [
                  "Quick review of the flashcards",
                  "Flashcards and quiz",
                  "Full module once more",
                ];
                const isLastItem = index === reviewDates.length - 1;
                return (
                  <div
                    key={index}
                    className={`flex w-full items-center gap-4 px-4 md:px-6 py-4 flex-col sm:flex-row text-left ${
                      !isLastItem
                        ? "border-b border-solid border-neutral-border"
                        : ""
                    }`}
                  >
                    <IconWithBackground
                      icon={<FeatherCalendarCheck />}
                      className="self-start"
                    />
                    <div className="flex grow shrink-0 basis-0 flex-col items-start">
                      <span className="text-body-bold font-body-bold text-default-font">
                        {date.toLocaleDateString("en-US", { weekday: "long" })}
                      </span>
                      <span className="text-caption font-caption text-subtext-color">
                        {reviewLabels[index]}
                      </span>
                    </div>
                    <Badge variant="neutral">
                      {date.toLocaleDateString("en-US", {
                        month: "short",
                        day: "numeric",
                      })}
                    </Badge>
                  </div>
                );
              })
            ) : (
              <div className="p-6 text-center w-full text-subtext-color">
                Mark this module complete to get your review dates.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
  const getNextButtonText = () => {
    switch (activeTab) {
      case "summary":
        return "Next: Diagrams";
      case "diagrams":
        return "Next: Flashcards";
      case "flashcards":
        return "Next: Quiz";
      case "quiz":
        return "Next: Audio";
      case "audio":
        return "Next: Review Plan";
      default:
        return "Next";
    }
  };

  const getPreviousButtonText = () => {
    switch (activeTab) {
      case "diagrams":
        return "Previous: Summary";
      case "flashcards":
        return "Previous: Diagrams";
      case "quiz":
        return "Previous: Flashcards";
      case "audio":
        return "Previous: Quiz";
      case "review":
        return "Previous: Audio";
      default:
        return "Previous";
    }
  };

  const showPreviousButton = activeTab !== "summary";
  const showNextButton = activeTab !== "review";

  return (
    <div className="container max-w-none flex w-full grow shrink-0 basis-0 flex-col items-start gap-6 md:gap-8 bg-default-background py-6 md:py-12 px-4 md:px-8">
      <Breadcrumbs>
        <Breadcrumbs.Item
          onClick={handleBreadcrumbClick}
          className="cursor-pointer hover:text-brand-600"
        >
          Study Modules
        </Breadcrumbs.Item>
        <Breadcrumbs.Divider />
        <Breadcrumbs.Item active={true}>{topic}</Breadcrumbs.Item>
      </Breadcrumbs>
      <div className="flex w-full flex-col items-start gap-6">
        <div className="flex w-full items-start justify-between flex-col lg:flex-row gap-6">
          <div className="flex grow shrink-0 basis-0 flex-col items-start gap-2">
            <div className="flex items-center gap-3 flex-col sm:flex-row text-left">
              <IconWithBackground
                variant="success"
                size="large"
                icon={<FeatherBookOpen />}
              />
              <span className="text-heading-2 md:text-heading-1 font-heading-2 md:font-heading-1 text-default-font">
                {topic}
              </span>
            </div>
            <div className="flex items-center gap-4 flex-wrap justify-center sm:justify-start">
              {pageContent.source.url ? (
                <a
                  className="text-body font-body text-brand-700 underline"
                  href={pageContent.source.url}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {pageContent.source.label} (CC BY-SA)
                </a>
              ) : (
                <Badge variant="neutral" icon={<FeatherFileText />}>
                  {pageContent.source.label}
                </Badge>
              )}
            </div>
          </div>
          <div className="flex items-center gap-2 w-full lg:w-auto flex-col sm:flex-row">
            <Button
              icon={<FeatherCheck />}
              onClick={handleMarkComplete}
              disabled={isCompleted}
              className="w-full sm:w-auto"
            >
              {isCompleted ? "Completed" : "Mark Complete"}
            </Button>
          </div>
        </div>
        <Progress value={progress} className="w-full" />
        <div className="w-full overflow-x-auto">
          <Tabs className="min-w-max">
            <Tabs.Item
              active={activeTab === "summary"}
              icon={<FeatherFileText />}
              onClick={() => setActiveTab("summary")}
            >
              Summary
            </Tabs.Item>
            <Tabs.Item
              active={activeTab === "diagrams"}
              icon={<FeatherNetwork />}
              onClick={() => setActiveTab("diagrams")}
            >
              Diagrams
            </Tabs.Item>
            <Tabs.Item
              active={activeTab === "flashcards"}
              icon={<FeatherLayers />}
              onClick={() => setActiveTab("flashcards")}
            >
              Flashcards
            </Tabs.Item>
            <Tabs.Item
              active={activeTab === "quiz"}
              icon={<FeatherHelpCircle />}
              onClick={() => setActiveTab("quiz")}
            >
              Quiz
            </Tabs.Item>
            <Tabs.Item
              active={activeTab === "audio"}
              icon={<FeatherHeadphones />}
              onClick={() => setActiveTab("audio")}
            >
              Audio
            </Tabs.Item>
            <Tabs.Item
              active={activeTab === "review"}
              icon={<FeatherCalendar />}
              onClick={() => setActiveTab("review")}
            >
              Review Plan
            </Tabs.Item>
          </Tabs>
        </div>
      </div>
      {activeTab === "summary" && renderSummaryContent()}
      {activeTab === "diagrams" && renderDiagramsContent()}
      {activeTab === "flashcards" && renderFlashcardsContent()}
      {activeTab === "quiz" && renderQuizContent()}
      {activeTab === "audio" && renderAudioContent()}
      {activeTab === "review" && renderReviewPlanContent()}
      <div className="flex w-full items-center justify-between border-t border-solid border-neutral-border bg-white px-4 md:px-8 py-4 flex-col sm:flex-row gap-4">
        {showPreviousButton ? (
          <Button
            variant="neutral-secondary"
            icon={<FeatherArrowLeft />}
            onClick={handlePrevious}
            className="w-full sm:w-auto order-2 sm:order-1"
          >
            {getPreviousButtonText()}
          </Button>
        ) : (
          <div className="w-full sm:w-auto order-2 sm:order-1" />
        )}
        {showNextButton ? (
          <Button
            icon={<FeatherArrowRight />}
            onClick={handleNext}
            className="w-full sm:w-auto order-1 sm:order-2"
          >
            {getNextButtonText()}
          </Button>
        ) : (
          <div className="w-full sm:w-auto order-1 sm:order-2" />
        )}
      </div>
    </div>
  );
};
