import React, { useState, useEffect } from "react";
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
  FeatherActivity,
  FeatherAlertCircle,
  FeatherHelpCircle
} from "@subframe/core";
import { useQuizzes } from "../hooks/useQuizzes";
import { Quiz } from "../types/database";
import { useStudyModules } from "../hooks/useStudyModules";
import { studyPageContentService } from "../services/studyPageContent";
import { generateLearningMaterial, AIGenerationError } from "../services/aiGenerationService";
import { quizzesService } from "../services/quizzes";
import { useAuth } from "../hooks/useAuth";

// ... inside the QuizzesPage component


export const QuizzesPage: React.FC = () => {
  const { user } = useAuth();
  const [searchValue, setSearchValue] = useState("");
  const [thisWeekFilter, setThisWeekFilter] = useState(false);
  const [highScoresFilter, setHighScoresFilter] = useState(false);
  const [isQuizModalOpen, setIsQuizModalOpen] = useState(false);
  const [isSelectTopicOpen, setIsSelectTopicOpen] = useState(false);
  const [isGenerateQuizOpen, setIsGenerateQuizOpen] = useState(false);
  const [isViewQuestionsOpen, setIsViewQuestionsOpen] = useState(false);
  const [selectedQuizType, setSelectedQuizType] = useState<'quiz' | 'practice' | 'retake'>('quiz');
  const [selectedQuizName, setSelectedQuizName] = useState("");
  const [selectedQuizId, setSelectedQuizId] = useState("");
  const [selectedQuizIsStudyModule, setSelectedQuizIsStudyModule] = useState(false);
  const [studyModuleQuizzes, setStudyModuleQuizzes] = useState<Quiz[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [localQuizResults, setLocalQuizResults] = useState<Record<string, {
    score: number;
    totalQuestions: number;
    timeSpent: number;
    completedAt: string;
  }>>({});

  const { quizzes, loading: quizzesLoading, error: quizzesError, refetch, createQuiz, updateQuizResults } = useQuizzes();
  const { studyModules, loading: modulesLoading } = useStudyModules();

  // Reset selected quiz states when modal closes
  useEffect(() => {
    if (!isQuizModalOpen) {
      setSelectedQuizId("");
      setSelectedQuizName("");
      setSelectedQuizIsStudyModule(false);
    }
  }, [isQuizModalOpen]);

  // Load quizzes from study modules
  useEffect(() => {
    const loadStudyModuleQuizzes = async () => {
      try {
        setIsLoading(true);
        
        // Create an array to hold all the quizzes from study modules
        const moduleQuizzes: Quiz[] = [];
        
        // For each study module, check if it has a quiz
        for (const module of studyModules) {
          try {
            // Fetch the study page content for this module
            const pageContent = await studyPageContentService.getStudyPageContent(module.id);
            
            // If the module has a quiz, create a quiz object for it
            if (pageContent && pageContent.quiz && pageContent.quiz.questions && pageContent.quiz.questions.length > 0) {
              // Check if we have local results for this quiz
              const localResult = localQuizResults[module.id];
              
              const quiz: Quiz = {
                id: module.id,
                user_id: module.user_id,
                title: module.title,
                questions: pageContent.quiz.questions,
                total_questions: pageContent.quiz.questions.length,
                score: localResult?.score || null,
                completed_at: localResult?.completedAt || null,
                time_spent: localResult?.timeSpent || null,
                created_at: module.created_at,
                updated_at: module.updated_at
              };
              
              moduleQuizzes.push(quiz);
            }
          } catch (err) {
            console.error(`Error loading quiz for module ${module.id}:`, err);
            // Continue with other modules even if one fails
          }
        }
        
        setStudyModuleQuizzes(moduleQuizzes);
        setError(null);
      } catch (err) {
        console.error('Error loading study module quizzes:', err);
        setError('Failed to load quizzes from study modules');
      } finally {
        setIsLoading(false);
      }
    };
    
    if (!modulesLoading) {
      loadStudyModuleQuizzes();
    }
  }, [studyModules, modulesLoading, localQuizResults]);

  // Load saved quiz results from localStorage on component mount
  useEffect(() => {
    const savedResults = localStorage.getItem('studyModuleQuizResults');
    if (savedResults) {
      try {
        const parsedResults = JSON.parse(savedResults);
        setLocalQuizResults(parsedResults);
      } catch (err) {
        console.error('Error parsing saved quiz results:', err);
      }
    }
  }, []);

  const handleStartQuiz = () => {
    setSelectedQuizType('quiz');
    setSelectedQuizName('Biology Quiz');
    setSelectedQuizId('');
    setSelectedQuizIsStudyModule(false);
    setIsQuizModalOpen(true);
  };

  const handleStartPractice = () => {
    setSelectedQuizType('practice');
    setSelectedQuizName('Practice Quiz');
    setSelectedQuizId('');
    setSelectedQuizIsStudyModule(false);
    setIsQuizModalOpen(true);
  };

  const handleSelectTopic = () => {
    setIsSelectTopicOpen(true);
  };

  const handleTopicSelected = (topic: string) => {
    setSelectedQuizType('quiz');
    setSelectedQuizName(`${topic} Quiz`);
    setSelectedQuizId('');
    setSelectedQuizIsStudyModule(false);
    setIsQuizModalOpen(true);
  };

  const handleGenerateQuiz = () => {
    setIsGenerateQuizOpen(true);
  };

  const handleQuizGenerated = async (quizData: {
  topic: string;
  difficulty: string;
  questionCount: number;
}) => {
  if (!user) {
    setError("You must be logged in to create a quiz.");
    return;
  }
  try {
    setIsLoading(true);
    const query = `Generate a ${quizData.difficulty} quiz with ${quizData.questionCount} questions about ${quizData.topic}.`;
    const aiContent = await generateLearningMaterial(query);

    if (aiContent.quiz && aiContent.quiz.questions) {
      const newQuiz = {
        title: `${quizData.topic} (${quizData.difficulty})`,
        questions: aiContent.quiz.questions,
        total_questions: aiContent.quiz.questions.length,
        score: null,
        completed_at: null,
        time_spent: null,
        user_id: user.id
      };
      await createQuiz(newQuiz);
    } else {
      throw new Error("The AI service did not return any questions for the quiz.");
    }
  } catch (err) {
    console.error('Error creating quiz:', err);
    if (err instanceof AIGenerationError) {
      setError(err.message);
    } else {
      setError("An unexpected error occurred while generating the quiz.");
    }
  } finally {
    setIsLoading(false);
  }
};

  const handleRetake = (quiz: Quiz) => {
    setSelectedQuizType('retake');
    setSelectedQuizName(quiz.title);
    setSelectedQuizId(quiz.id);
    setSelectedQuizIsStudyModule(studyModuleQuizzes.some(q => q.id === quiz.id));
    setIsQuizModalOpen(true);
  };

  const handleTakeQuiz = (quiz: Quiz) => {
    setSelectedQuizType('quiz');
    setSelectedQuizName(quiz.title);
    setSelectedQuizId(quiz.id);
    setSelectedQuizIsStudyModule(studyModuleQuizzes.some(q => q.id === quiz.id));
    setIsQuizModalOpen(true);
  };

  const handleViewQuestions = (quiz: Quiz) => {
    setSelectedQuizName(quiz.title);
    setSelectedQuizId(quiz.id);
    setIsViewQuestionsOpen(true);
  };

  const handleQuizComplete = async (score: number, totalQuestions: number, timeSpent: number) => {
    if (selectedQuizId) {
      try {
        if (selectedQuizIsStudyModule) {
          // For study module quizzes, store results in localStorage
          const completedAt = new Date().toISOString();
          
          // Update local state
          setLocalQuizResults(prev => ({
            ...prev,
            [selectedQuizId]: {
              score,
              totalQuestions,
              timeSpent,
              completedAt
            }
          }));
          
          // Save to localStorage
          const savedResults = localStorage.getItem('studyModuleQuizResults');
          const existingResults = savedResults ? JSON.parse(savedResults) : {};
          const updatedResults = {
            ...existingResults,
            [selectedQuizId]: {
              score,
              totalQuestions,
              timeSpent,
              completedAt
            }
          };
          localStorage.setItem('studyModuleQuizResults', JSON.stringify(updatedResults));
          
          // Update the study module quizzes array with the new results
          setStudyModuleQuizzes(prev => 
            prev.map(quiz => 
              quiz.id === selectedQuizId 
                ? {
                    ...quiz,
                    score,
                    total_questions: totalQuestions,
                    time_spent: timeSpent,
                    completed_at: completedAt
                  }
                : quiz
            )
          );
        } else {
          // For regular quizzes, update in the database
          await updateQuizResults(selectedQuizId, score, totalQuestions, timeSpent);
        }
      } catch (err) {
        console.error('Error updating quiz results:', err);
      }
    }
  };

  // Generate sample questions for a topic
  const generateSampleQuestions = (topic: string, count: number, difficulty: string) => {
    const questionTemplates = {
      'Biology Basics': [
        {
          question: "What is the basic unit of life?",
          options: ["Cell", "Tissue", "Organ", "Organism"],
          correctAnswer: 0
        },
        {
          question: "Which process do plants use to make food?",
          options: ["Respiration", "Photosynthesis", "Digestion", "Circulation"],
          correctAnswer: 1
        }
      ],
      'Cell Structure': [
        {
          question: "What controls the activities of a cell?",
          options: ["Cytoplasm", "Cell membrane", "Nucleus", "Mitochondria"],
          correctAnswer: 2
        },
        {
          question: "Which organelle is known as the powerhouse of the cell?",
          options: ["Nucleus", "Ribosome", "Mitochondria", "Golgi apparatus"],
          correctAnswer: 2
        }
      ]
    };

    const templates = questionTemplates[topic as keyof typeof questionTemplates] || questionTemplates['Biology Basics'];
    const questions = [];
    
    for (let i = 0; i < count; i++) {
      const template = templates[i % templates.length];
      questions.push({
        ...template,
        id: `q${i + 1}`,
        difficulty
      });
    }
    
    return questions;
  };

  // Combine regular quizzes and study module quizzes
  const allQuizzes = [...quizzes, ...studyModuleQuizzes];

  // Filter quizzes based on search and filters
  const filteredQuizzes = allQuizzes.filter(quiz => {
    const matchesSearch = quiz.title.toLowerCase().includes(searchValue.toLowerCase());
    
    if (!matchesSearch) return false;

    if (thisWeekFilter) {
      const weekAgo = new Date();
      weekAgo.setDate(weekAgo.getDate() - 7);
      const quizDate = quiz.created_at ? new Date(quiz.created_at) : new Date();
      if (quizDate < weekAgo) return false;
    }

    if (highScoresFilter) {
      if (!quiz.score || !quiz.total_questions) return false;
      const percentage = (quiz.score / quiz.total_questions) * 100;
      if (percentage < 80) return false;
    }

    return true;
  });

  // Calculate performance stats
  const completedQuizzes = allQuizzes.filter(q => q.completed_at);
  const biologyQuizzes = completedQuizzes.filter(q => q.title.toLowerCase().includes('biology'));
  const chemistryQuizzes = completedQuizzes.filter(q => q.title.toLowerCase().includes('chemistry'));
  const physicsQuizzes = completedQuizzes.filter(q => q.title.toLowerCase().includes('physics'));

  const calculateAverage = (quizzes: Quiz[]) => {
    if (quizzes.length === 0) return 0;
    const total = quizzes.reduce((sum, quiz) => {
      if (quiz.score && quiz.total_questions) {
        return sum + (quiz.score / quiz.total_questions) * 100;
      }
      return sum;
    }, 0);
    return Math.round(total / quizzes.length);
  };

  const biologyAvg = calculateAverage(biologyQuizzes);
  const chemistryAvg = calculateAverage(chemistryQuizzes);
  const physicsAvg = calculateAverage(physicsQuizzes);

  const loading = quizzesLoading || isLoading;
  const combinedError = quizzesError || error;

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

  if (combinedError) {
    return (
      <div className="container max-w-none flex w-full grow shrink-0 basis-0 flex-col items-start gap-6 md:gap-8 bg-default-background py-6 md:py-12 px-4 md:px-8">
        <Alert
          variant="error"
          icon={<FeatherAlertCircle />}
          title="Error Loading Quizzes"
          description={combinedError}
          actions={
            <Button variant="neutral-secondary" onClick={refetch}>
              Retry
            </Button>
          }
        />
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
        >
          Start Quiz
        </Button>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 w-full">
        <div className="flex flex-col items-center gap-4 rounded-md border border-solid border-neutral-border bg-default-background px-4 md:px-6 py-4 md:py-6">
          <IconWithBackground size="large" icon={<FeatherZap />} />
          <div className="flex w-full flex-col items-center gap-1 text-center">
            <span className="text-heading-3 font-heading-3 text-default-font">
              Quick Practice
            </span>
            <span className="text-body font-body text-subtext-color">
              Random questions
            </span>
          </div>
          <Button
            icon={<FeatherPlay />}
            onClick={handleStartPractice}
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
              Choose specific subjects to review
            </span>
          </div>
          <Button
            icon={<FeatherPlay />}
            onClick={handleSelectTopic}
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
              Create AI-generated quiz
            </span>
          </div>
          <Button
            icon={<FeatherPlus />}
            onClick={handleGenerateQuiz}
            className="w-full"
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
                {allQuizzes.length === 0 ? 'No Quizzes Yet' : 'No Quizzes Match Your Search'}
              </span>
              <span className="text-body font-body text-subtext-color">
                {allQuizzes.length === 0 
                  ? 'Create your first quiz to start testing your knowledge'
                  : 'Try adjusting your search or filter criteria'
                }
              </span>
            </div>
            {allQuizzes.length === 0 && (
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
                        icon={studyModuleQuizzes.some(q => q.id === quiz.id) ? <FeatherBook /> : <FeatherHelpCircle />} 
                      />
                      <span className="text-body-bold font-body-bold text-default-font">
                        {quiz.title}
                      </span>
                    </div>
                  </Table.Cell>
                  <Table.Cell>
                    <Badge variant={
                      !quiz.score || !quiz.total_questions ? 'neutral' : 
                      (quiz.score / quiz.total_questions) >= 0.8 ? 'success' : 'warning'
                    }>
                      {quiz.score && quiz.total_questions 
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
                          View Questions
                        </Button>
                      )}
                      <Button
                        variant="brand-secondary"
                        size="small"
                        onClick={() => quiz.completed_at ? handleRetake(quiz) : handleTakeQuiz(quiz)}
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
            <div className="flex w-full items-center gap-2">
              <span className="w-24 flex-none text-body-bold font-body-bold text-default-font">
                Biology
              </span>
              <Progress value={biologyAvg} />
              <span className="w-12 flex-none text-body font-body text-subtext-color">
                {biologyAvg}%
              </span>
            </div>
            <div className="flex w-full items-center gap-2">
              <span className="w-24 flex-none text-body-bold font-body-bold text-default-font">
                Chemistry
              </span>
              <Progress value={chemistryAvg} />
              <span className="w-12 flex-none text-body font-body text-subtext-color">
                {chemistryAvg}%
              </span>
            </div>
            <div className="flex w-full items-center gap-2">
              <span className="w-24 flex-none text-body-bold font-body-bold text-default-font">
                Physics
              </span>
              <Progress value={physicsAvg} />
              <span className="w-12 flex-none text-body font-body text-subtext-color">
                {physicsAvg}%
              </span>
            </div>
          </div>
        </div>
        <div className="flex grow shrink-0 basis-0 flex-col items-start gap-4 rounded-md border border-solid border-neutral-border bg-default-background px-4 md:px-6 py-4 md:py-6">
          <span className="text-heading-3 font-heading-3 text-default-font">
            Areas to Review
          </span>
          <div className="flex w-full flex-col items-start gap-2">
            {completedQuizzes
              .filter(quiz => {
                if (!quiz.score || !quiz.total_questions) return false;
                return (quiz.score / quiz.total_questions) < 0.7;
              })
              .slice(0, 3)
              .map((quiz, index) => (
                <div key={quiz.id} className="flex w-full items-center gap-2">
                  <IconWithBackground variant="warning" icon={<FeatherAlertCircle />} />
                  <span className="text-body font-body text-default-font">
                    {quiz.title}
                  </span>
                </div>
              ))
            }
            {completedQuizzes.filter(quiz => {
              if (!quiz.score || !quiz.total_questions) return false;
              return (quiz.score / quiz.total_questions) < 0.7;
            }).length === 0 && (
              <div className="flex w-full items-center gap-2">
                <IconWithBackground variant="success" icon={<FeatherActivity />} />
                <span className="text-body font-body text-default-font">
                  Great job! No areas need review.
                </span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Quiz Modal */}
      <QuizModal
        open={isQuizModalOpen}
        onOpenChange={setIsQuizModalOpen}
        quizType={selectedQuizType}
        quizName={selectedQuizName}
        quizId={selectedQuizId}
        onQuizComplete={handleQuizComplete}
      />

      {/* Select Topic Modal */}
      <SelectTopicModal
        open={isSelectTopicOpen}
        onOpenChange={setIsSelectTopicOpen}
        onStartQuiz={handleTopicSelected}
      />

      {/* Generate Quiz Modal */}
      <GenerateQuizModal
        open={isGenerateQuizOpen}
        onOpenChange={setIsGenerateQuizOpen}
        onGenerateQuiz={handleQuizGenerated}
      />

      {/* View Questions Modal */}
      <ViewQuestionsModal
        open={isViewQuestionsOpen}
        onOpenChange={setIsViewQuestionsOpen}
        quizName={selectedQuizName}
        quizId={selectedQuizId}
      />
    </div>
  );
};