import React, { useState, useEffect, lazy, Suspense } from "react";
import { Breadcrumbs } from "../ui/components/Breadcrumbs";
import { IconWithBackground } from "../ui/components/IconWithBackground";
import { FeatherLeaf } from "@subframe/core";
import { Badge } from "../ui/components/Badge";
import { FeatherFileText } from "@subframe/core";
import { FeatherClock } from "@subframe/core";
import { Button } from "../ui/components/Button";
import { FeatherShare2 } from "@subframe/core";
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
import { FeatherDroplet } from "@subframe/core";
import { FeatherWind } from "@subframe/core";
import { FeatherZap } from "@subframe/core";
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
import { DropdownMenu } from "../ui/components/DropdownMenu";
import { FeatherUser } from "@subframe/core";
import * as SubframeCore from "@subframe/core";
import { FeatherMic } from "@subframe/core";
import { FeatherPause } from "@subframe/core";
import { FeatherPlay } from "@subframe/core";
import { FeatherRewind } from "@subframe/core";
import { FeatherFastForward } from "@subframe/core";
import { FeatherVolume2 } from "@subframe/core";
import { FeatherChevronDown, FeatherChevronUp } from "@subframe/core";
import { FeatherTrendingUp } from "@subframe/core";
import { FeatherTarget } from "@subframe/core";
import { FeatherCalendarCheck } from "@subframe/core";
import { FeatherChevronLeft } from "@subframe/core";
import { FeatherChevronRight } from "@subframe/core";
import { Loader } from "../ui/components/Loader";
import { Alert } from "../ui/components/Alert";
import { NavigationProps } from "../types";
import { useStudyModules } from "../hooks/useStudyModules";
import { useStudyPageContent } from "../hooks/useStudyPageContent";
import { useUserProgress } from "../hooks/useUserProgress";
import { useAuth } from "../hooks/useAuth";
import { useAudioPlayer } from "../contexts/AudioContext";
import { generateAudioFromText } from "../services/audioGenerationService";

const MermaidDiagram = lazy(() =>
  import("../components/MermaidDiagram").then((module) => ({
    default: module.MermaidDiagram,
  }))
);

interface StudyPageProps extends NavigationProps {}

const formatTime = (timeInSeconds: number) => {
  if (isNaN(timeInSeconds) || timeInSeconds < 0) return "00:00";
  const minutes = Math.floor(timeInSeconds / 60);
  const seconds = Math.floor(timeInSeconds % 60);
  return `${minutes.toString().padStart(2, "0")}:${seconds
    .toString()
    .padStart(2, "0")}`;
};

export const StudyPage: React.FC<StudyPageProps> = ({
  currentPage,
  onNavigate,
}) => {
  const [topic, setTopic] = useState("Photosynthesis");
  const [activeTab, setActiveTab] = useState("summary");
  const [progress, setProgress] = useState(45);
  const [isCompleted, setIsCompleted] = useState(false);
  const [diagramView, setDiagramView] = useState("mindMap");
  const [moduleId, setModuleId] = useState<string | null>(null);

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

  const [pushNotifications, setPushNotifications] = useState(false);
  const [emailReminders, setEmailReminders] = useState(false);

  const [playbackSpeed, setPlaybackSpeed] = useState("1.0x");
  const [isAudioLoading, setIsAudioLoading] = useState(false);
  const [isTranscriptExpanded, setIsTranscriptExpanded] = useState(false);
  const audioPlayer = useAudioPlayer();
  const [reviewDates, setReviewDates] = useState<Date[]>([]);

  const { studyModules, updateProgress: updateModuleProgress } =
    useStudyModules();
  const { pageContent, loading, error } = useStudyPageContent(
    moduleId || undefined
  );
  const { updateTopicProgress, addStudyTime } = useUserProgress();
  const { user } = useAuth();

  useEffect(() => {
    const storedModuleId = sessionStorage.getItem("studyModuleId");
    const storedTopic = sessionStorage.getItem("studyTopic");

    if (storedModuleId) {
      setModuleId(storedModuleId);
      sessionStorage.removeItem("studyModuleId");
    } else if (storedTopic) {
      setTopic(storedTopic);
      const module = studyModules.find((m) =>
        m.title.toLowerCase().includes(storedTopic.toLowerCase())
      );
      if (module) {
        setModuleId(module.id);
        setProgress(module.progress);
        setIsCompleted(module.status === "completed");
      }
      sessionStorage.removeItem("studyTopic");
    }
  }, [studyModules]);

  useEffect(() => {
    if (moduleId) {
      const module = studyModules.find((m) => m.id === moduleId);
      if (module) {
        setTopic(module.title.replace(" Explained", ""));
        setProgress(module.progress);
        setIsCompleted(module.status === "completed");
      }
    }
  }, [moduleId, studyModules]);

  useEffect(() => {
    if (!moduleId || !topic || !user?.id) return;
    const startTime = Date.now();
    return () => {
      const endTime = Date.now();
      const studyTimeMinutes = Math.round((endTime - startTime) / (1000 * 60));
      if (studyTimeMinutes >= 1) {
        addStudyTime(topic, studyTimeMinutes).catch((err) => {
          console.error("Error recording study time:", err);
        });
      }
    };
  }, [moduleId, topic, user?.id, addStudyTime]);

  useEffect(() => {
    if (moduleId) {
      const tabProgress = {
        summary: 20,
        diagrams: 40,
        flashcards: 60,
        quiz: 80,
        audio: 90,
        review: 100,
      };

      const newProgress =
        tabProgress[activeTab as keyof typeof tabProgress] || 0;
      if (newProgress > progress) {
        setProgress(newProgress);
        if (newProgress >= progress + 20) {
          updateModuleProgress(moduleId, newProgress).catch((err) => {
            console.error("Error updating module progress:", err);
          });
        }
      }
    }
  }, [activeTab, moduleId, progress, updateModuleProgress]);

  useEffect(() => {
    // When the module is marked as complete, calculate the review dates
    if (isCompleted) {
      const today = new Date();
      const nextReviewDates = [
        new Date(new Date().setDate(today.getDate() + 1)), // 1 day from now
        new Date(new Date().setDate(today.getDate() + 7)), // 7 days from now
        new Date(new Date().setDate(today.getDate() + 30)), // 30 days from now
      ];
      setReviewDates(nextReviewDates);
    }
  }, [isCompleted]);

  const handleMarkComplete = async () => {
    if (moduleId && user?.id) {
      try {
        await updateModuleProgress(moduleId, 100);
        setIsCompleted(true);
        setProgress(100);
        await updateTopicProgress(topic, 100, user.id);
      } catch (err) {
        console.error("Error updating progress:", err);
      }
    }
  };

  const handlePrevious = () => {
    const tabs = [
      "summary",
      "diagrams",
      "flashcards",
      "quiz",
      "audio",
      "review",
    ];
    const currentIndex = tabs.indexOf(activeTab);
    if (currentIndex > 0) {
      setActiveTab(tabs[currentIndex - 1]);
    }
  };

  const handleNext = () => {
    const tabs = [
      "summary",
      "diagrams",
      "flashcards",
      "quiz",
      "audio",
      "review",
    ];
    const currentIndex = tabs.indexOf(activeTab);
    if (currentIndex < tabs.length - 1) {
      setActiveTab(tabs[currentIndex + 1]);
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
    console.log("Card response:", response);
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

  const handleSubmitAnswer = () => setShowAnswer(true);

  const handlePreviousQuestion = () => {
    if (currentQuestion > 0) {
      setCurrentQuestion(currentQuestion - 1);
      setSelectedAnswers([false, false, false, false]);
      setShowAnswer(false);
    }
  };

  const handleNextQuestion = () => {
    if (
      pageContent?.quiz?.questions &&
      currentQuestion < pageContent.quiz.questions.length - 1
    ) {
      setCurrentQuestion(currentQuestion + 1);
      setSelectedAnswers([false, false, false, false]);
      setShowAnswer(false);
    }
  };

  const handlePlayPause = async () => {
    if (audioPlayer.currentTrack?.id === moduleId) {
      if (audioPlayer.isPlaying) {
        audioPlayer.pause();
      } else {
        audioPlayer.resume();
      }
      return;
    }

    const transcript = pageContent?.audio?.transcript;
    if (!transcript) {
      alert("No audio transcript available for this module.");
      return;
    }

    setIsAudioLoading(true);
    try {
      const audioUrl = await generateAudioFromText(transcript);
      audioPlayer.play({
        id: moduleId!,
        src: audioUrl,
        title: `${topic} Audio`,
      });
    } catch (error) {
      console.error("Failed to generate audio:", error);
      alert("Sorry, the audio could not be generated.");
    } finally {
      setIsAudioLoading(false);
    }
  };

  const handleSpeedChange = () => {
    const speeds = ["1.0x", "1.25x", "1.5x", "2.0x"];
    const currentIndex = speeds.indexOf(playbackSpeed);
    const nextIndex = (currentIndex + 1) % speeds.length;
    setPlaybackSpeed(speeds[nextIndex]);
  };

  const handleToggleTranscript = () =>
    setIsTranscriptExpanded(!isTranscriptExpanded);

  const getTopicDescription = (topicName: string) => {
    if (pageContent?.summary?.simpleExplanation) {
      return pageContent.summary.simpleExplanation.split(".")[0] + ".";
    }
    const descriptions: { [key: string]: string } = {
      Photosynthesis:
        "Think of photosynthesis like a tiny solar-powered kitchen inside plants that turns sunlight, water, and air into food and oxygen",
      "Cell Biology":
        "Explore the fundamental building blocks of life and understand how cells function and interact",
      "Chemical Bonds":
        "Learn about the forces that hold atoms together and how they form molecules",
      "Genetics Fundamentals":
        "Discover how traits are passed from parents to offspring through DNA",
      "Plant Reproduction":
        "Understand how plants create new generations through various reproductive strategies",
      "Cellular Respiration":
        "Learn how cells break down glucose to release energy for life processes",
      "Daily Review Session":
        "Review your flashcards and reinforce your learning with spaced repetition",
      "Chemical Bonds Review":
        "Strengthen your understanding of chemical bonding concepts",
    };
    return (
      descriptions[topicName] ||
      "Explore this fascinating topic and deepen your understanding"
    );
  };

  const getIconComponent = (iconName?: string) => {
    switch (iconName) {
      case "leaf":
        return <FeatherLeaf />;
      case "sun":
        return <FeatherSun />;
      case "droplet":
        return <FeatherDroplet />;
      case "wind":
        return <FeatherWind />;
      case "zap":
        return <FeatherZap />;
      case "activity":
        return <FeatherSun />;
      case "target":
        return <FeatherTarget />;
      case "list":
        return <FeatherList />;
      case "link":
        return <FeatherSun />;
      case "grid":
        return <FeatherSun />;
      default:
        return <FeatherSun />;
    }
  };

  if (loading) {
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

  if (error) {
    return (
      <div className="container max-w-none flex w-full grow shrink-0 basis-0 flex-col items-start gap-6 md:gap-8 bg-default-background py-6 md:py-12 px-4 md:px-8">
        <Alert
          variant="error"
          icon={<FeatherAlertCircle />}
          title="Error Loading Study Content"
          description={error}
          actions={
            <Button
              variant="neutral-secondary"
              onClick={() => onNavigate?.("study-modules")}
            >
              Back to Study Modules
            </Button>
          }
        />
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
            className="self-center sm:self-start"
          />
          <div className="flex flex-col items-start gap-2 text-center sm:text-left">
            <span className="text-heading-3 font-heading-3 text-default-font">
              Simple Explanation
            </span>
            <span className="text-body font-body text-default-font">
              {pageContent?.summary?.simpleExplanation ||
                "This topic explores fundamental concepts and principles that will enhance your understanding of the subject matter."}
            </span>
          </div>
        </div>
        <div className="flex w-full flex-col items-start gap-4">
          <div className="flex w-full items-start gap-4 flex-col sm:flex-row">
            <IconWithBackground
              variant="success"
              size="large"
              icon={<FeatherList />}
              className="self-center sm:self-start"
            />
            <span className="text-heading-3 font-heading-3 text-default-font text-center sm:text-left">
              Key Points
            </span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 w-full">
            {pageContent?.summary?.keyPoints ? (
              pageContent.summary.keyPoints.map((point, index) => (
                <div
                  key={index}
                  className="flex flex-col items-start gap-4 rounded-md border border-solid border-neutral-border bg-default-background px-4 md:px-6 py-4 md:py-6"
                >
                  <div className="flex w-full items-start gap-4 flex-col sm:flex-row text-center sm:text-left">
                    <IconWithBackground
                      variant="success"
                      icon={getIconComponent(point.icon)}
                      className="self-center sm:self-start"
                    />
                    <span className="text-body font-body text-default-font">
                      {point.title}: {point.description}
                    </span>
                  </div>
                </div>
              ))
            ) : (
              <>
                <div className="flex flex-col items-start gap-4 rounded-md border border-solid border-neutral-border bg-default-background px-4 md:px-6 py-4 md:py-6">
                  <div className="flex w-full items-start gap-4 flex-col sm:flex-row text-center sm:text-left">
                    <IconWithBackground
                      variant="success"
                      icon={<FeatherZap />}
                      className="self-center sm:self-start"
                    />
                    <span className="text-body font-body text-default-font">
                      Core concepts and fundamental principles
                    </span>
                  </div>
                </div>
                <div className="flex flex-col items-start gap-4 rounded-md border border-solid border-neutral-border bg-default-background px-4 md:px-6 py-4 md:py-6">
                  <div className="flex w-full items-start gap-4 flex-col sm:flex-row text-center sm:text-left">
                    <IconWithBackground
                      variant="success"
                      icon={<FeatherBookOpen />}
                      className="self-center sm:self-start"
                    />
                    <span className="text-body font-body text-default-font">
                      Real-world applications and examples
                    </span>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
      {/* <img
        className="h-48 md:h-64 w-full flex-none rounded-lg object-cover"
        src="https://images.unsplash.com/photo-1501004318641-b39e6451bec6?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&auto=format&fit=crop&w=2340&q=80"
        alt={`${topic} illustration`}
        loading="lazy"
      /> */}
    </div>
  );

  const renderDiagramsContent = () => {
    const mindMapChart =
      pageContent?.diagrams?.mindMap &&
      pageContent.diagrams.mindMap.trim().length > 0
        ? pageContent.diagrams.mindMap
        : "graph TD; A[Mind Map Not Available];";

    const linearFlowChart =
      pageContent?.diagrams?.linearFlow &&
      pageContent.diagrams.linearFlow.trim().length > 0
        ? pageContent.diagrams.linearFlow
        : "graph LR; A[Linear Flow Not Available];";

    if (
      pageContent?.diagrams?.mindMap &&
      pageContent.diagrams.mindMap.trim().length === 0
    ) {
      console.error("Received empty mindMap string from backend.");
    }

    if (
      pageContent?.diagrams?.linearFlow &&
      pageContent.diagrams.linearFlow.trim().length === 0
    ) {
      console.error("Received empty linearFlow string from backend.");
    }

    return (
      <div className="flex w-full grow shrink-0 basis-0 flex-col items-start gap-6">
        <div
          className={`flex w-full flex-col items-start gap-6 rounded-md border border-solid border-neutral-border bg-neutral-50 px-4 md:px-8 py-6 md:py-8 ${
            isDiagramsFullscreen
              ? "fixed inset-0 z-50 h-screen w-screen rounded-none"
              : "h-[500px]"
          }`}
        >
          <div className="flex w-full items-center justify-between flex-col lg:flex-row gap-4">
            <ToggleGroup value={diagramView} onValueChange={setDiagramView}>
              <ToggleGroup.Item icon={<FeatherNetwork />} value="mindMap">
                Mind Map
              </ToggleGroup.Item>
              <ToggleGroup.Item icon={<FeatherArrowRight />} value="linearFlow">
                Linear Flow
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
                    diagramView === "mindMap" ? mindMapChart : linearFlowChart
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
            <span className="text-heading-2 font-heading-2 text-default-font text-center">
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
                className="self-center sm:self-start"
              />
              <span className="text-heading-2 font-heading-2 text-default-font text-center sm:text-left">
                {currentQuizData.question}
              </span>
            </div>
            <div className="flex w-full flex-col items-start gap-4">
              {currentQuizData.options.map((option: string, index: number) => (
                <CheckboxCard
                  key={index}
                  checked={selectedAnswers[index]}
                  onCheckedChange={() => handleAnswerSelect(index)}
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
                    className="self-center sm:self-start"
                  />{" "}
                  <div className="flex flex-col items-start gap-2 text-center sm:text-left">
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
      ? (audioPlayer.currentTime / audioPlayer.duration) * 100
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
              <SubframeCore.DropdownMenu.Root>
                <SubframeCore.DropdownMenu.Trigger asChild={true}>
                  <Button
                    variant="neutral-secondary"
                    icon={<FeatherMic />}
                    onClick={() => {}}
                  >
                    Voice Style
                  </Button>
                </SubframeCore.DropdownMenu.Trigger>
                <SubframeCore.DropdownMenu.Portal>
                  <SubframeCore.DropdownMenu.Content
                    side="bottom"
                    align="end"
                    sideOffset={4}
                    asChild={true}
                  >
                    <DropdownMenu>
                      <DropdownMenu.DropdownItem icon={<FeatherUser />}>
                        Narrator A (Default)
                      </DropdownMenu.DropdownItem>
                      <DropdownMenu.DropdownItem icon={<FeatherUser />}>
                        Narrator B
                      </DropdownMenu.DropdownItem>
                    </DropdownMenu>
                  </SubframeCore.DropdownMenu.Content>
                </SubframeCore.DropdownMenu.Portal>
              </SubframeCore.DropdownMenu.Root>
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
                    isAudioLoading ? (
                      <Loader size="small" />
                    ) : isThisModulePlaying ? (
                      <FeatherPause />
                    ) : (
                      <FeatherPlay />
                    )
                  }
                  onClick={handlePlayPause}
                  disabled={isAudioLoading}
                />
                <IconButton
                  size="small"
                  icon={<FeatherRewind />}
                  onClick={() =>
                    audioPlayer.seek(Math.max(audioPlayer.currentTime - 10, 0))
                  }
                />
                <IconButton
                  size="small"
                  icon={<FeatherFastForward />}
                  onClick={() =>
                    audioPlayer.seek(
                      Math.min(
                        audioPlayer.currentTime + 10,
                        audioPlayer.duration
                      )
                    )
                  }
                />
                <IconButton
                  size="small"
                  icon={<FeatherVolume2 />}
                  onClick={() => console.log("Volume")}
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
                    : "00:00"}
                </span>
              </div>
              <div className="flex items-center justify-end gap-1">
                <Button
                  variant="neutral-tertiary"
                  size="small"
                  onClick={handleSpeedChange}
                >
                  {playbackSpeed}
                </Button>
              </div>
            </div>
            <div className="flex w-full flex-col items-start gap-4 rounded-md border border-solid border-neutral-border bg-default-background px-4 md:px-6 py-4 md:py-6">
              <span className="text-body-bold font-body-bold text-default-font">
                {isTranscriptExpanded
                  ? "Full Transcript"
                  : "Transcript Preview"}
              </span>
              <span className="text-body font-body text-default-font">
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
          <div className="flex items-center gap-4 flex-col sm:flex-row text-center sm:text-left">
            <IconWithBackground size="large" icon={<FeatherTrendingUp />} />
            <span className="text-heading-2 font-heading-2 text-default-font">
              Your Learning Progress
            </span>
          </div>
          <Badge variant="success" icon={<FeatherTarget />}>
            {progress}% Mastery
          </Badge>
        </div>
        <div className="flex w-full flex-col items-start gap-6">
          <div className="flex w-full flex-col items-start gap-2">
            <span className="text-body-bold font-body-bold text-default-font">
              Retention Strength
            </span>
            <Progress value={progress} />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 w-full">
            <div className="flex flex-col items-start gap-4 rounded-md border border-solid border-neutral-border bg-default-background px-4 md:px-6 py-4 md:py-6">
              <div className="flex w-full items-start gap-4 flex-col sm:flex-row text-center sm:text-left">
                <IconWithBackground
                  icon={<FeatherCalendar />}
                  className="self-center sm:self-start"
                />
                <span className="text-body-bold font-body-bold text-default-font">
                  Next Review:{" "}
                  {reviewDates.length > 0
                    ? reviewDates[0].toLocaleDateString("en-US", {
                        weekday: "long",
                      })
                    : "N/A"}
                </span>
              </div>
            </div>
            <div className="flex flex-col items-start gap-4 rounded-md border border-solid border-neutral-border bg-default-background px-4 md:px-6 py-4 md:py-6">
              <div className="flex w-full items-start gap-4 flex-col sm:flex-row text-center sm:text-left">
                <IconWithBackground
                  icon={<FeatherClock />}
                  className="self-center sm:self-start"
                />
                <span className="text-body-bold font-body-bold text-default-font">
                  Review Time: 10 minutes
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
                  "Quick Review - 10 cards",
                  "Full Review - 20 cards",
                  "Comprehensive - All cards",
                ];
                const isLastItem = index === reviewDates.length - 1;
                return (
                  <div
                    key={index}
                    className={`flex w-full items-center gap-4 px-4 md:px-6 py-4 flex-col sm:flex-row text-center sm:text-left ${
                      !isLastItem
                        ? "border-b border-solid border-neutral-border"
                        : ""
                    }`}
                  >
                    <IconWithBackground
                      icon={<FeatherCalendarCheck />}
                      className="self-center sm:self-start"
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
                Complete the module to generate your personalized review plan.
              </div>
            )}
          </div>
        </div>
        <div className="flex w-full flex-col items-start gap-4">
          <span className="text-heading-3 font-heading-3 text-default-font">
            Review Reminders
          </span>
          <div className="flex w-full flex-col items-start gap-4">
            {/* <-- MODIFICATION: Ensure checkboxes are interactive --> */}
            <CheckboxCard
              checked={pushNotifications}
              onCheckedChange={setPushNotifications}
            >
              <div className="flex flex-col items-start text-center sm:text-left">
                <span className="text-body-bold font-body-bold text-default-font">
                  Push Notifications
                </span>
                <span className="text-caption font-caption text-subtext-color">
                  Get notified when it's time to review
                </span>
              </div>
            </CheckboxCard>
            <CheckboxCard
              checked={emailReminders}
              onCheckedChange={setEmailReminders}
            >
              <div className="flex flex-col items-start text-center sm:text-left">
                <span className="text-body-bold font-body-bold text-default-font">
                  Email Reminders
                </span>
                <span className="text-caption font-caption text-subtext-color">
                  Receive daily digest of review tasks
                </span>
              </div>
            </CheckboxCard>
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
            <div className="flex items-center gap-3 flex-col sm:flex-row text-center sm:text-left">
              <IconWithBackground
                variant="success"
                size="large"
                icon={<FeatherLeaf />}
              />
              <span className="text-heading-2 md:text-heading-1 font-heading-2 md:font-heading-1 text-default-font">
                {pageContent?.title || topic}
              </span>
            </div>
            <span className="text-body font-body text-subtext-color text-center sm:text-left">
              {getTopicDescription(topic)}
            </span>
            <div className="flex items-center gap-4 flex-wrap justify-center sm:justify-start">
              <Badge variant="neutral" icon={<FeatherFileText />}>
                Generated base on the query
              </Badge>
              <Badge variant="neutral" icon={<FeatherClock />}>
                Est. 15 minutes
              </Badge>
            </div>
          </div>
          <div className="flex items-center gap-2 w-full lg:w-auto flex-col sm:flex-row">
            {/* <Button
              variant="neutral-secondary"
              icon={<FeatherShare2 />}
              onClick={handleShare}
              className="w-full sm:w-auto"
            >
              Share
            </Button> */}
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

export default { StudyPage };
