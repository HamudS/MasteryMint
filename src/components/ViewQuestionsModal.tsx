import React, { useState, useEffect } from "react";
import { DialogLayout } from "../ui/layouts/DialogLayout";
import { IconButton } from "../ui/components/IconButton";
import { FeatherX } from "@subframe/core";
import { IconWithBackground } from "../ui/components/IconWithBackground";
import { FeatherBookOpen } from "@subframe/core";
import { Badge } from "../ui/components/Badge";
import { Button } from "../ui/components/Button";
import { FeatherChevronLeft } from "@subframe/core";
import { FeatherChevronRight } from "@subframe/core";
import { FeatherCheck } from "@subframe/core";
import { FeatherX as FeatherXIcon } from "@subframe/core";
import { useQuizzes } from "../hooks/useQuizzes";
import { Loader } from "../ui/components/Loader";
import { Alert } from "../ui/components/Alert";
import { FeatherAlertCircle } from "@subframe/core";
import { studyPageContentService } from "../services/studyPageContent";

interface ViewQuestionsModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  quizName?: string;
  quizId?: string;
}

interface QuizQuestion {
  id: string;
  question: string;
  options: string[];
  correctAnswer: number;
  userAnswer?: number;
}

export const ViewQuestionsModal: React.FC<ViewQuestionsModalProps> = ({
  open,
  onOpenChange,
  quizName = "Biology Quiz",
  quizId
}) => {
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const { quizzes } = useQuizzes();

  // Load quiz questions when modal opens
  useEffect(() => {
    if (open && quizId) {
      loadQuizQuestions();
    }
  }, [open, quizId, quizzes]);

  const loadQuizQuestions = async () => {
    if (!quizId) return;
    
    try {
      setLoading(true);
      setError(null);
      
      // First check if it's a regular quiz
      const quiz = quizzes.find(q => q.id === quizId);
      
      if (quiz && quiz.questions) {
        // Add mock user answers for demonstration
        const questionsWithAnswers = (quiz.questions as QuizQuestion[]).map((q, index) => ({
          ...q,
          userAnswer: index % 3 === 0 ? q.correctAnswer : (q.correctAnswer + 1) % q.options.length
        }));
        setQuestions(questionsWithAnswers);
      } else {
        // If not found in regular quizzes, check if it's a study module quiz
        try {
          const pageContent = await studyPageContentService.getStudyPageContent(quizId);
          if (pageContent && pageContent.quiz && pageContent.quiz.questions) {
            // Add mock user answers for demonstration
            const questionsWithAnswers = (pageContent.quiz.questions as QuizQuestion[]).map((q, index) => ({
              ...q,
              userAnswer: index % 3 === 0 ? q.correctAnswer : (q.correctAnswer + 1) % q.options.length
            }));
            setQuestions(questionsWithAnswers);
          } else {
            // Fallback to sample questions
            setQuestions(getSampleQuestions());
          }
        } catch (err) {
          console.error('Error loading study module quiz:', err);
          setQuestions(getSampleQuestions());
        }
      }
    } catch (err) {
      console.error('Error loading quiz questions:', err);
      setError('Failed to load quiz questions');
      setQuestions(getSampleQuestions());
    } finally {
      setLoading(false);
    }
  };

  const getSampleQuestions = (): QuizQuestion[] => {
    return [
      {
        id: "q1",
        question: "Which component is essential for plants to begin the process of photosynthesis?",
        options: ["Sunlight", "Soil nutrients", "Root system", "Flower petals"],
        correctAnswer: 0,
        userAnswer: 0
      },
      {
        id: "q2",
        question: "Where does photosynthesis primarily occur in plants?",
        options: ["Roots", "Leaves", "Stems", "Flowers"],
        correctAnswer: 1,
        userAnswer: 1
      },
      {
        id: "q3",
        question: "What gas is released as a byproduct of photosynthesis?",
        options: ["Carbon dioxide", "Nitrogen", "Oxygen", "Hydrogen"],
        correctAnswer: 2,
        userAnswer: 1 // Wrong answer
      },
      {
        id: "q4",
        question: "Which molecule stores the energy produced in photosynthesis?",
        options: ["Water", "Carbon dioxide", "Oxygen", "Glucose"],
        correctAnswer: 3,
        userAnswer: 3
      },
      {
        id: "q5",
        question: "What pigment is primarily responsible for capturing light energy?",
        options: ["Chlorophyll", "Carotene", "Anthocyanin", "Xanthophyll"],
        correctAnswer: 0,
        userAnswer: 2 // Wrong answer
      }
    ];
  };

  const handlePrevious = () => {
    if (currentQuestion > 0) {
      setCurrentQuestion(currentQuestion - 1);
    }
  };

  const handleNext = () => {
    if (currentQuestion < questions.length - 1) {
      setCurrentQuestion(currentQuestion + 1);
    }
  };

  const handleClose = () => {
    onOpenChange(false);
    setCurrentQuestion(0);
  };

  if (loading) {
    return (
      <DialogLayout open={open} onOpenChange={onOpenChange}>
        <div className="flex h-full w-full flex-col items-center justify-center gap-6 bg-default-background px-8 py-8">
          <div className="flex flex-col items-center gap-4">
            <Loader size="large" />
            <span className="text-body font-body text-subtext-color">
              Loading quiz questions...
            </span>
          </div>
        </div>
      </DialogLayout>
    );
  }

  if (error) {
    return (
      <DialogLayout open={open} onOpenChange={onOpenChange}>
        <div className="flex h-full w-full flex-col items-center gap-6 bg-default-background px-8 py-8">
          <Alert
            variant="error"
            icon={<FeatherAlertCircle />}
            title="Error Loading Questions"
            description={error}
            actions={
              <Button variant="neutral-secondary" onClick={loadQuizQuestions}>
                Retry
              </Button>
            }
          />
        </div>
      </DialogLayout>
    );
  }

  if (questions.length === 0) {
    return (
      <DialogLayout open={open} onOpenChange={onOpenChange}>
        <div className="flex h-full w-full flex-col items-center gap-6 bg-default-background px-8 py-8">
          <div className="flex flex-col items-center gap-4 text-center">
            <IconWithBackground size="large" icon={<FeatherBookOpen />} />
            <span className="text-heading-3 font-heading-3 text-default-font">
              No Questions Available
            </span>
            <span className="text-body font-body text-subtext-color">
              This quiz doesn't have any questions yet.
            </span>
            <Button
              variant="neutral-secondary"
              onClick={handleClose}
            >
              Close
            </Button>
          </div>
        </div>
      </DialogLayout>
    );
  }

  const currentQ = questions[currentQuestion];
  const isCorrect = currentQ.userAnswer === currentQ.correctAnswer;
  const correctCount = questions.filter(q => q.userAnswer === q.correctAnswer).length;
  const score = Math.round((correctCount / questions.length) * 100);

  return (
    <DialogLayout open={open} onOpenChange={onOpenChange}>
      <div className="flex w-full max-w-4xl flex-col items-start gap-6 bg-default-background px-8 py-8">
        <div className="flex w-full items-center justify-between">
          <div className="flex items-center gap-4">
            <IconWithBackground size="large" icon={<FeatherBookOpen />} />
            <div className="flex flex-col items-start gap-1">
              <span className="text-heading-2 font-heading-2 text-default-font">
                {quizName} - Questions Review
              </span>
              <div className="flex items-center gap-2">
                <Badge variant="neutral">
                  Question {currentQuestion + 1} of {questions.length}
                </Badge>
                <Badge variant={score >= 70 ? 'success' : 'warning'}>
                  Score: {correctCount}/{questions.length} ({score}%)
                </Badge>
              </div>
            </div>
          </div>
          <IconButton
            variant="neutral-secondary"
            icon={<FeatherX />}
            onClick={handleClose}
          />
        </div>
        
        <div className="flex w-full flex-col items-start gap-6">
          <div className="flex w-full flex-col items-start gap-6 rounded-lg border border-solid border-neutral-border bg-neutral-50 px-6 py-6">
            <div className="flex w-full items-start gap-4">
              <IconWithBackground 
                size="large" 
                variant={isCorrect ? "success" : "error"}
                icon={isCorrect ? <FeatherCheck /> : <FeatherXIcon />}
              />
              <div className="flex flex-col items-start gap-4 flex-1">
                <span className="text-heading-3 font-heading-3 text-default-font">
                  {currentQ.question}
                </span>
                
                <div className="flex w-full flex-col items-start gap-3">
                  {currentQ.options.map((option, index) => {
                    const isUserAnswer = currentQ.userAnswer === index;
                    const isCorrectAnswer = currentQ.correctAnswer === index;
                    
                    let bgColor = "bg-default-background border-neutral-border";
                    let textColor = "text-default-font";
                    
                    if (isCorrectAnswer) {
                      bgColor = "bg-success-50 border-success-200";
                      textColor = "text-success-800";
                    } else if (isUserAnswer && !isCorrectAnswer) {
                      bgColor = "bg-error-50 border-error-200";
                      textColor = "text-error-800";
                    }
                    
                    return (
                      <div
                        key={index}
                        className={`flex w-full items-center gap-3 rounded-md border border-solid px-4 py-3 ${bgColor}`}
                      >
                        <div className="flex items-center gap-2">
                          {isCorrectAnswer && (
                            <IconWithBackground 
                              size="small" 
                              variant="success" 
                              icon={<FeatherCheck />} 
                            />
                          )}
                          {isUserAnswer && !isCorrectAnswer && (
                            <IconWithBackground 
                              size="small" 
                              variant="error" 
                              icon={<FeatherXIcon />} 
                            />
                          )}
                        </div>
                        <span className={`text-body-bold font-body-bold ${textColor}`}>
                          {option}
                        </span>
                        <div className="flex items-center gap-2 ml-auto">
                          {isCorrectAnswer && (
                            <Badge variant="success" size="small">Correct</Badge>
                          )}
                          {isUserAnswer && !isCorrectAnswer && (
                            <Badge variant="error" size="small">Your Answer</Badge>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
          
          <div className="flex w-full items-center justify-between">
            <Button
              variant="neutral-secondary"
              icon={<FeatherChevronLeft />}
              onClick={handlePrevious}
              disabled={currentQuestion === 0}
            >
              Previous
            </Button>
            
            <div className="flex items-center gap-2">
              {questions.map((_, index) => (
                <div
                  key={index}
                  className={`h-2 w-2 rounded-full cursor-pointer ${
                    index === currentQuestion 
                      ? 'bg-brand-600' 
                      : questions[index].userAnswer === questions[index].correctAnswer
                        ? 'bg-success-400'
                        : 'bg-error-400'
                  }`}
                  onClick={() => setCurrentQuestion(index)}
                />
              ))}
            </div>
            
            <Button
              variant="neutral-secondary"
              icon={<FeatherChevronRight />}
              onClick={handleNext}
              disabled={currentQuestion === questions.length - 1}
            >
              Next
            </Button>
          </div>
        </div>
      </div>
    </DialogLayout>
  );
};