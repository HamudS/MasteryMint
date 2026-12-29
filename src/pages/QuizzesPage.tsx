import React, { useState } from "react";
import { Button } from "../ui/components/Button";
import { IconWithBackground } from "../ui/components/IconWithBackground";
import { TextField } from "../ui/components/TextField";
import { CheckboxCard } from "../ui/components/CheckboxCard";
import { Table } from "../ui/components/Table";
import { Badge } from "../ui/components/Badge";
import { Progress } from "../ui/components/Progress";
import { Loader } from "../ui/components/Loader";
import { Alert } from "../ui/components/Alert";
import { QuizModal } from "../components/QuizModal";
import { SelectTopicModal } from "../components/SelectTopicModal";
import { GenerateQuizModal } from "../components/GenerateQuizModal";
import { ViewQuestionsModal } from "../components/ViewQuestionsModal";
import { 
  FeatherPlay, 
  FeatherZap, 
  FeatherBook, 
  FeatherPlus, 
  FeatherSearch,
  FeatherAlertCircle,
  FeatherHelpCircle
} from "@subframe/core";
import { useQuizzes } from "../hooks/useQuizzes";
import { quizzesService } from "../services/quizzes";
import { createQuestions, MaterialError } from "../services/material";
import { Difficulty } from "../services/material/generate";
import { Quiz, QuizQuestion } from "../types/database";

const percent = (quiz: Quiz) => Math.round(((quiz.score ?? 0) / (quiz.total_questions || 1)) * 100);

export const QuizzesPage: React.FC = () => {
  const [searchValue, setSearchValue] = useState("");
  const [thisWeekFilter, setThisWeekFilter] = useState(false);
  const [highScoresFilter, setHighScoresFilter] = useState(false);
  const [isQuizModalOpen, setIsQuizModalOpen] = useState(false);
  const [isSelectTopicOpen, setIsSelectTopicOpen] = useState(false);
  const [isGenerateQuizOpen, setIsGenerateQuizOpen] = useState(false);
  const [isViewQuestionsOpen, setIsViewQuestionsOpen] = useState(false);
  const [activeQuiz, setActiveQuiz] = useState<{ quiz: Quiz | null; questions: QuizQuestion[] }>({ quiz: null, questions: [] });
  const [viewedQuiz, setViewedQuiz] = useState<Quiz | null>(null);
  const [generating, setGenerating] = useState("");
  const [error, setError] = useState("");

  const { quizzes, loading, refetch, createQuiz } = useQuizzes();

  const openQuiz = (quiz: Quiz) => {
    setActiveQuiz({ quiz, questions: quiz.questions });
    setIsQuizModalOpen(true);
  };

  // The first quiz not taken yet, or the one with the lowest score
  const handleStartQuiz = () => {
    const next = quizzes.find((quiz) => !quiz.completed_at) ?? [...quizzes].sort((a, b) => percent(a) - percent(b))[0];
    if (next) openQuiz(next);
  };

  // Ten random questions from every quiz. The score isn't saved.
  const handleStartPractice = () => {
    const questions = quizzes
      .flatMap((quiz) => quiz.questions)
      .map((question) => ({ question, rank: Math.random() }))
      .sort((a, b) => a.rank - b.rank)
      .slice(0, 10)
      .map(({ question }) => question);
    setActiveQuiz({ quiz: null, questions });
    setIsQuizModalOpen(true);
  };

  const handleSelectTopic = () => {
    setIsSelectTopicOpen(true);
  };

  const makeQuiz = async (topic: string, count: number, difficulty: Difficulty) => {
    setError("");
    setGenerating(topic);
    try {
      const questions = await createQuestions(topic, count, difficulty);
      openQuiz(await createQuiz(topic, questions));
    } catch (err) {
      setError(err instanceof MaterialError ? err.message : "Couldn’t make that quiz. Please try again.");
    } finally {
      setGenerating("");
    }
  };

  const handleGenerateQuiz = () => {
    setIsGenerateQuizOpen(true);
  };

  const handleViewQuestions = (quiz: Quiz) => {
    setViewedQuiz(quiz);
    setIsViewQuestionsOpen(true);
  };

  const handleQuizComplete = async (answers: number[], seconds: number) => {
    if (!activeQuiz.quiz) return;
    await quizzesService.saveResult(activeQuiz.quiz, answers, activeQuiz.questions, seconds);
    await refetch();
  };

  const filteredQuizzes = quizzes.filter((quiz) => {
    if (!quiz.title.toLowerCase().includes(searchValue.toLowerCase())) return false;
    if (thisWeekFilter && Date.now() - new Date(quiz.created_at).getTime() > 7 * 24 * 60 * 60 * 1000) return false;
    if (highScoresFilter && (!quiz.completed_at || percent(quiz) < 80)) return false;
    return true;
  });

  const completedQuizzes = quizzes
    .filter((quiz) => quiz.completed_at)
    .sort((a, b) => (b.completed_at ?? "").localeCompare(a.completed_at ?? ""));
  const toReview = completedQuizzes.filter((quiz) => percent(quiz) < 70).slice(0, 3);

  if (loading) {
    return (
      <div className="flex h-full w-full items-center justify-center bg-default-background">
        <div className="flex flex-col items-center gap-4">
          <Loader size="large" />
          <span className="text-body font-body text-subtext-color">
            Loading your quizzes...
          </span>
        </div>
      </div>
    );
  }

  return (
    <div className="container max-w-none flex w-full grow shrink-0 basis-0 flex-col items-start gap-6 md:gap-8 bg-default-background py-6 md:py-12 px-4 md:px-8">
      <div className="flex w-full items-start justify-between flex-col lg:flex-row gap-4">
        <div className="flex grow shrink-0 basis-0 flex-col items-start gap-2 text-center lg:text-left">
          <span className="text-heading-2 md:text-heading-1 font-heading-2 md:font-heading-1 text-default-font">
            Quizzes
          </span>
          <span className="text-body font-body text-subtext-color">
            Test your knowledge and track your progress
          </span>
        </div>
        <Button
          icon={<FeatherPlay />}
          onClick={handleStartQuiz}
          className="w-full lg:w-auto"
          disabled={quizzes.length === 0}
        >
          Start Quiz
        </Button>
      </div>
      
      {error && <Alert variant="error" icon={<FeatherAlertCircle />} title="That didn’t work" description={error} />}
      {generating && (
        <div className="flex items-center gap-3" role="status">
          <Loader size="medium" />
          <span className="text-body font-body text-default-font">Making a quiz about {generating}…</span>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 w-full">
        <div className="flex flex-col items-center gap-4 rounded-md border border-solid border-neutral-border bg-default-background px-4 md:px-6 py-4 md:py-6">
          <IconWithBackground size="large" icon={<FeatherZap />} />
          <div className="flex w-full flex-col items-center gap-1 text-center">
            <span className="text-heading-3 font-heading-3 text-default-font">
              Quick Practice
            </span>
            <span className="text-body font-body text-subtext-color">
              Random questions from your quizzes
            </span>
          </div>
          <Button
            icon={<FeatherPlay />}
            onClick={handleStartPractice}
            disabled={quizzes.length === 0}
            className="w-full"
          >
            Start Practice
          </Button>
        </div>
        <div className="flex flex-col items-center gap-4 rounded-md border border-solid border-neutral-border bg-default-background px-4 md:px-6 py-4 md:py-6">
          <IconWithBackground
            variant="success"
            size="large"
            icon={<FeatherBook />}
          />
          <div className="flex w-full flex-col items-center gap-1 text-center">
            <span className="text-heading-3 font-heading-3 text-default-font">
              By Topic
            </span>
            <span className="text-body font-body text-subtext-color">
              Pick from a list of subjects
            </span>
          </div>
          <Button
            icon={<FeatherPlay />}
            onClick={handleSelectTopic}
            disabled={generating !== ""}
            className="w-full"
          >
            Select Topic
          </Button>
        </div>
        <div className="flex flex-col items-center gap-4 rounded-md border border-solid border-neutral-border bg-default-background px-4 md:px-6 py-4 md:py-6">
          <IconWithBackground
            variant="warning"
            size="large"
            icon={<FeatherZap />}
          />
          <div className="flex w-full flex-col items-center gap-1 text-center">
            <span className="text-heading-3 font-heading-3 text-default-font">
              Generate Quiz
            </span>
            <span className="text-body font-body text-subtext-color">
              On any topic you type
            </span>
          </div>
          <Button
            icon={<FeatherPlus />}
            onClick={handleGenerateQuiz}
            className="w-full"
            disabled={generating !== ""}
          >
            Generate Quiz
          </Button>
        </div>
      </div>
      
      <div className="flex w-full flex-col items-start gap-4">
        <div className="flex w-full flex-wrap items-center gap-4 flex-col lg:flex-row">
          <TextField
            className="h-auto grow shrink-0 basis-0 w-full lg:w-auto"
            variant="filled"
            label=""
            helpText=""
            icon={<FeatherSearch />}
          >
            <TextField.Input
              placeholder="Search quiz history..."
              value={searchValue}
              onChange={(event: React.ChangeEvent<HTMLInputElement>) => {
                setSearchValue(event.target.value);
              }}
            />
          </TextField>
          <div className="flex items-center gap-2 flex-wrap">
            <CheckboxCard
              hideCheckbox={true}
              checked={thisWeekFilter}
              onCheckedChange={setThisWeekFilter}
            >
              <span className="text-body-bold font-body-bold text-default-font">
                This Week
              </span>
            </CheckboxCard>
            <CheckboxCard
              hideCheckbox={true}
              checked={highScoresFilter}
              onCheckedChange={setHighScoresFilter}
            >
              <span className="text-body-bold font-body-bold text-default-font">
                High Scores
              </span>
            </CheckboxCard>
          </div>
        </div>
        
        {filteredQuizzes.length === 0 ? (
          <div className="flex w-full flex-col items-center gap-4 py-12 rounded-md border border-solid border-neutral-border bg-neutral-50">
            <IconWithBackground 
              size="large" 
              variant="neutral" 
              icon={<FeatherZap />} 
            />
            <div className="flex flex-col items-center gap-2 text-center">
              <span className="text-heading-3 font-heading-3 text-default-font">
                {quizzes.length === 0 ? 'No Quizzes Yet' : 'No Quizzes Match Your Search'}
              </span>
              <span className="text-body font-body text-subtext-color">
                {quizzes.length === 0 
                  ? 'Create your first quiz to start testing your knowledge'
                  : 'Try adjusting your search or filter criteria'
                }
              </span>
            </div>
            {quizzes.length === 0 && (
              <Button
                icon={<FeatherPlus />}
                onClick={handleGenerateQuiz}
              >
                Generate Quiz
              </Button>
            )}
          </div>
        ) : (
          <div className="w-full overflow-x-auto">
            <Table
              header={
                <Table.HeaderRow>
                  <Table.HeaderCell>QUIZ NAME</Table.HeaderCell>
                  <Table.HeaderCell>SCORE</Table.HeaderCell>
                  <Table.HeaderCell>DATE TAKEN</Table.HeaderCell>
                  <Table.HeaderCell>TIME SPENT</Table.HeaderCell>
                  <Table.HeaderCell />
                </Table.HeaderRow>
              }
            >
              {filteredQuizzes.map((quiz) => (
                <Table.Row key={quiz.id}>
                  <Table.Cell>
                    <div className="flex items-center gap-4">
                      <IconWithBackground 
                        variant="neutral"
                        icon={quiz.fromModule ? <FeatherBook /> : <FeatherHelpCircle />} 
                      />
                      <span className="text-body-bold font-body-bold text-default-font">
                        {quiz.title}
                      </span>
                    </div>
                  </Table.Cell>
                  <Table.Cell>
                    <Badge variant={
                      !quiz.completed_at ? 'neutral' : percent(quiz) >= 80 ? 'success' : 'warning'
                    }>
                      {quiz.completed_at
                        ? `${quiz.score}/${quiz.total_questions}` 
                        : 'Not taken'
                      }
                    </Badge>
                  </Table.Cell>
                  <Table.Cell>
                    <span className="text-body font-body text-subtext-color">
                      {quiz.completed_at 
                        ? new Date(quiz.completed_at).toLocaleDateString()
                        : 'Not taken'
                      }
                    </span>
                  </Table.Cell>
                  <Table.Cell>
                    <span className="text-body font-body text-subtext-color">
                      {quiz.time_spent 
                        ? `${Math.floor(quiz.time_spent / 60)}m ${quiz.time_spent % 60}s`
                        : '-'
                      }
                    </span>
                  </Table.Cell>
                  <Table.Cell>
                    <div className="flex items-center gap-2 flex-wrap">
                      {quiz.completed_at && (
                        <Button
                          variant="neutral-secondary"
                          size="small"
                          onClick={() => handleViewQuestions(quiz)}
                        >
                          View Answers
                        </Button>
                      )}
                      <Button
                        variant="brand-secondary"
                        size="small"
                        onClick={() => openQuiz(quiz)}
                      >
                        {quiz.completed_at ? 'Retake' : 'Take'}
                      </Button>
                    </div>
                  </Table.Cell>
                </Table.Row>
              ))}
            </Table>
          </div>
        )}
      </div>
      
      <div className="flex w-full items-start gap-4 flex-col lg:flex-row">
        <div className="flex grow shrink-0 basis-0 flex-col items-start gap-4 rounded-md border border-solid border-neutral-border bg-default-background px-4 md:px-6 py-4 md:py-6">
          <span className="text-heading-3 font-heading-3 text-default-font">
            Performance by Topic
          </span>
          <div className="flex w-full flex-col items-start gap-2">
            {completedQuizzes.slice(0, 5).map((quiz) => (
              <div key={quiz.id} className="flex w-full items-center gap-2">
                <span className="w-32 flex-none truncate text-body-bold font-body-bold text-default-font">{quiz.title}</span>
                <Progress value={percent(quiz)} />
                <span className="w-12 flex-none text-body font-body text-subtext-color">{percent(quiz)}%</span>
              </div>
            ))}
            {completedQuizzes.length === 0 && (
              <span className="text-body font-body text-subtext-color">Take a quiz to see how you did.</span>
            )}
          </div>
        </div>
        <div className="flex grow shrink-0 basis-0 flex-col items-start gap-4 rounded-md border border-solid border-neutral-border bg-default-background px-4 md:px-6 py-4 md:py-6">
          <span className="text-heading-3 font-heading-3 text-default-font">
            Areas to Review
          </span>
          <div className="flex w-full flex-col items-start gap-2">
            {toReview.map((quiz) => (
              <div key={quiz.id} className="flex w-full items-center gap-2">
                <IconWithBackground variant="warning" icon={<FeatherAlertCircle />} />
                <span className="text-body font-body text-default-font">{quiz.title}</span>
              </div>
            ))}
            {toReview.length === 0 && (
              <span className="text-body font-body text-subtext-color">
                {completedQuizzes.length === 0 ? "Topics you score under 70% on will show here." : "Nothing under 70%. Well done."}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Quiz Modal */}
      <QuizModal
        open={isQuizModalOpen}
        onOpenChange={setIsQuizModalOpen}
        questions={activeQuiz.questions}
        onQuizComplete={handleQuizComplete}
      />

      {/* Select Topic Modal */}
      <SelectTopicModal
        open={isSelectTopicOpen}
        onOpenChange={setIsSelectTopicOpen}
        onStartQuiz={(topic) => makeQuiz(topic, 10, "medium")}
      />

      {/* Generate Quiz Modal */}
      <GenerateQuizModal
        open={isGenerateQuizOpen}
        onOpenChange={setIsGenerateQuizOpen}
        onGenerateQuiz={({ topic, questionCount, difficulty }) => makeQuiz(topic, questionCount, difficulty as Difficulty)}
      />

      {/* View Questions Modal */}
      <ViewQuestionsModal
        open={isViewQuestionsOpen}
        onOpenChange={setIsViewQuestionsOpen}
        quiz={viewedQuiz}
      />
    </div>
  );
};