import React, { useState, useEffect } from "react";
import { DialogLayout } from "../ui/layouts/DialogLayout";
import { Badge } from "../ui/components/Badge";
import { FeatherHelpCircle } from "@subframe/core";
import { IconButton } from "../ui/components/IconButton";
import { FeatherMaximize2 } from "@subframe/core";
import { FeatherX } from "@subframe/core";
import { IconWithBackground } from "../ui/components/IconWithBackground";
import { FeatherSun } from "@subframe/core";
import { CheckboxCard } from "../ui/components/CheckboxCard";
import { Button } from "../ui/components/Button";
import { FeatherArrowLeft } from "@subframe/core";
import { FeatherCheck } from "@subframe/core";
import { FeatherArrowRight } from "@subframe/core";
import { useQuizzes } from "../hooks/useQuizzes";
import { Loader } from "../ui/components/Loader";
import { Alert } from "../ui/components/Alert";
import { FeatherAlertCircle } from "@subframe/core";
import { studyPageContentService } from "../services/studyPageContent";

interface QuizModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  quizType?: 'quiz' | 'practice' | 'retake';
  quizName?: string;
  quizId?: string;
  onQuizComplete?: (score: number, totalQuestions: number, timeSpent: number) => void;
}

interface Question {
  id: string;
  question: string;
  options: string[];
  correctAnswer: number;
  difficulty?: string;
}

export const QuizModal: React.FC<QuizModalProps> = ({
  open,
  onOpenChange,
  quizType = 'quiz',
  quizName = "Biology Quiz",
  quizId,
  onQuizComplete
}) => {
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [selectedAnswers, setSelectedAnswers] = useState<boolean[]>([false, false, false, false]);
  const [showAnswer, setShowAnswer] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [userAnswers, setUserAnswers] = useState<number[]>([]);
  const [startTime, setStartTime] = useState<number>(0);
  const [score, setScore] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const { quizzes } = useQuizzes();

  // Load quiz questions when modal opens
  useEffect(() => {
    if (open) {
      loadQuizQuestions();
    }
  }, [open, quizId, quizzes]);

  const loadQuizQuestions = async () => {
    if (!open) return;
    
    try {
      setLoading(true);
      setError(null);
      setStartTime(Date.now());
      setCurrentQuestion(0);
      setUserAnswers([]);
      setScore(0);
      setSelectedAnswers([false, false, false, false]);
      setShowAnswer(false);
      
      let loadedQuestions: Question[] = [];
      
      if (quizId) {
        // First check if it's a regular quiz
        const quiz = quizzes.find(q => q.id === quizId);
        
        if (quiz && quiz.questions) {
          loadedQuestions = quiz.questions as Question[];
        } else {
          // If not found in regular quizzes, check if it's a study module quiz
          try {
            const pageContent = await studyPageContentService.getStudyPageContent(quizId);
            if (pageContent && pageContent.quiz && pageContent.quiz.questions) {
              loadedQuestions = pageContent.quiz.questions as Question[];
            }
          } catch (err) {
            console.error('Error loading study module quiz:', err);
          }
        }
      }
      
      // If no questions found or practice mode, use default questions
      if (loadedQuestions.length === 0 || quizType === 'practice') {
        loadedQuestions = getDefaultQuestions();
        
        // For practice mode, limit to 5 questions
        if (quizType === 'practice') {
          loadedQuestions = loadedQuestions.slice(0, 5);
        }
      }
      
      setQuestions(loadedQuestions);
    } catch (err) {
      console.error('Error loading quiz questions:', err);
      setError('Failed to load quiz questions');
    } finally {
      setLoading(false);
    }
  };

  const getDefaultQuestions = (): Question[] => {
    const defaultQuestions: Question[] = [
      {
        id: "q1",
        question: "Which component is essential for plants to begin the process of photosynthesis?",
        options: ["Sunlight", "Soil nutrients", "Root system", "Flower petals"],
        correctAnswer: 0
      },
      {
        id: "q2",
        question: "Where does photosynthesis primarily occur in plants?",
        options: ["Roots", "Leaves", "Stems", "Flowers"],
        correctAnswer: 1
      },
      {
        id: "q3",
        question: "What gas is released as a byproduct of photosynthesis?",
        options: ["Carbon dioxide", "Nitrogen", "Oxygen", "Hydrogen"],
        correctAnswer: 2
      },
      {
        id: "q4",
        question: "Which molecule stores the energy produced in photosynthesis?",
        options: ["Water", "Carbon dioxide", "Oxygen", "Glucose"],
        correctAnswer: 3
      },
      {
        id: "q5",
        question: "What pigment is primarily responsible for capturing light energy?",
        options: ["Chlorophyll", "Carotene", "Anthocyanin", "Xanthophyll"],
        correctAnswer: 0
      },
      {
        id: "q6",
        question: "What is the chemical equation for photosynthesis?",
        options: [
          "6CO₂ + 6H₂O + light → C₆H₁₂O₆ + 6O₂",
          "C₆H₁₂O₆ + 6O₂ → 6CO₂ + 6H₂O + ATP",
          "2H₂O + light → 4H⁺ + 4e⁻ + O₂",
          "CO₂ + H₂O → CH₂O + O₂"
        ],
        correctAnswer: 0
      },
      {
        id: "q7",
        question: "In which part of the chloroplast does photosynthesis occur?",
        options: ["Stroma", "Thylakoids", "Outer membrane", "Inner membrane"],
        correctAnswer: 1
      },
      {
        id: "q8",
        question: "What are the two main stages of photosynthesis?",
        options: [
          "Light reactions and Calvin cycle",
          "Glycolysis and Krebs cycle",
          "Photolysis and carbon fixation",
          "Absorption and reflection"
        ],
        correctAnswer: 0
      },
      {
        id: "q9",
        question: "Which factor does NOT directly affect the rate of photosynthesis?",
        options: ["Light intensity", "Temperature", "CO₂ concentration", "Soil pH"],
        correctAnswer: 3
      },
      {
        id: "q10",
        question: "What is the primary purpose of photosynthesis for plants?",
        options: [
          "To produce oxygen for animals",
          "To create glucose for energy",
          "To absorb carbon dioxide",
          "To release water vapor"
        ],
        correctAnswer: 1
      }
    ];

    return defaultQuestions;
  };

  const handleAnswerSelect = (index: number) => {
    const newAnswers = [...selectedAnswers];
    // Clear previous selections
    newAnswers.fill(false);
    // Set the new selection
    newAnswers[index] = true;
    setSelectedAnswers(newAnswers);
  };

  const handleSubmitAnswer = () => {
    const selectedIndex = selectedAnswers.findIndex(answer => answer);
    const newUserAnswers = [...userAnswers];
    newUserAnswers[currentQuestion] = selectedIndex;
    setUserAnswers(newUserAnswers);
    
    // Check if answer is correct
    if (selectedIndex === questions[currentQuestion].correctAnswer) {
      setScore(score + 1);
    }
    
    setShowAnswer(true);
  };

  const handlePreviousQuestion = () => {
    if (currentQuestion > 0) {
      setCurrentQuestion(currentQuestion - 1);
      setSelectedAnswers([false, false, false, false]);
      setShowAnswer(false);
      
      // Restore previous answer if it exists
      const previousAnswer = userAnswers[currentQuestion - 1];
      if (previousAnswer !== undefined) {
        const newAnswers = [false, false, false, false];
        newAnswers[previousAnswer] = true;
        setSelectedAnswers(newAnswers);
        setShowAnswer(true);
      }
    }
  };

  const handleNextQuestion = () => {
    if (currentQuestion < questions.length - 1) {
      setCurrentQuestion(currentQuestion + 1);
      setSelectedAnswers([false, false, false, false]);
      setShowAnswer(false);
      
      // Restore next answer if it exists
      const nextAnswer = userAnswers[currentQuestion + 1];
      if (nextAnswer !== undefined) {
        const newAnswers = [false, false, false, false];
        newAnswers[nextAnswer] = true;
        setSelectedAnswers(newAnswers);
        setShowAnswer(true);
      }
    } else {
      // Quiz completed
      const timeSpent = Math.floor((Date.now() - startTime) / 1000);
      if (onQuizComplete) {
        onQuizComplete(score, questions.length, timeSpent);
      }
      onOpenChange(false);
    }
  };

  const handleFullscreenToggle = () => {
    setIsFullscreen(!isFullscreen);
  };

  const handleClose = () => {
    onOpenChange(false);
    // Reset state when closing
    setCurrentQuestion(0);
    setSelectedAnswers([false, false, false, false]);
    setShowAnswer(false);
    setIsFullscreen(false);
    setUserAnswers([]);
    setScore(0);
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
            title="Error Loading Quiz"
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
            <IconWithBackground size="large" icon={<FeatherHelpCircle />} />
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

  const currentQuizData = questions[currentQuestion];

  return (
    <DialogLayout open={open} onOpenChange={onOpenChange}>
      <div className={`flex h-full w-full flex-col items-center gap-6 bg-default-background px-8 py-8 ${
        isFullscreen ? 'fixed inset-0 z-50' : ''
      }`}>
        <div className="flex w-full max-w-[768px] items-center justify-between">
          <Badge variant="neutral" icon={<FeatherHelpCircle />}>
            Question {currentQuestion + 1} of {questions.length}
          </Badge>
          <div className="flex items-center gap-2">
            <IconButton
              variant="neutral-secondary"
              icon={isFullscreen ? <FeatherMaximize2 /> : <FeatherMaximize2 />}
              onClick={handleFullscreenToggle}
            />
            <IconButton
              variant="neutral-secondary"
              icon={<FeatherX />}
              onClick={handleClose}
            />
          </div>
        </div>
        
        <div className="flex w-full max-w-[768px] flex-col items-center gap-8">
          <div className="flex w-full flex-col items-start gap-6 rounded-lg border border-solid border-neutral-border bg-neutral-50 px-8 py-12">
            <div className="flex w-full items-start gap-4">
              <IconWithBackground size="large" icon={<FeatherSun />} />
              <span className="text-heading-2 font-heading-2 text-default-font">
                {currentQuizData.question}
              </span>
            </div>
            <div className="flex w-full flex-col items-start gap-4">
              {currentQuizData.options.map((option, index) => (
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
            
            {showAnswer && (
              <div className={`flex w-full items-start gap-4 rounded-md border border-solid px-4 py-4 ${
                selectedAnswers[currentQuizData.correctAnswer] 
                  ? 'border-success-600 bg-success-50' 
                  : 'border-error-600 bg-error-50'
              }`}>
                <IconWithBackground 
                  variant={selectedAnswers[currentQuizData.correctAnswer] ? "success" : "error"} 
                />
                <div className="flex flex-col items-start gap-2">
                  <span className={`text-body-bold font-body-bold ${
                    selectedAnswers[currentQuizData.correctAnswer] ? 'text-success-700' : 'text-error-700'
                  }`}>
                    {selectedAnswers[currentQuizData.correctAnswer] ? 'Correct!' : 'Incorrect'}
                  </span>
                  <span className={`text-body font-body ${
                    selectedAnswers[currentQuizData.correctAnswer] ? 'text-success-700' : 'text-error-700'
                  }`}>
                    {selectedAnswers[currentQuizData.correctAnswer] 
                      ? `Great job! ${currentQuizData.options[currentQuizData.correctAnswer]} is the correct answer.`
                      : `The correct answer is: ${currentQuizData.options[currentQuizData.correctAnswer]}`
                    }
                  </span>
                </div>
              </div>
            )}
          </div>
          
          <div className="flex w-full items-center justify-between">
            <Button
              variant="neutral-secondary"
              icon={<FeatherArrowLeft />}
              onClick={handlePreviousQuestion}
              disabled={currentQuestion === 0}
            >
              Previous
            </Button>
            
            {!showAnswer ? (
              <Button
                icon={<FeatherCheck />}
                onClick={handleSubmitAnswer}
                disabled={!selectedAnswers.some(answer => answer)}
              >
                Submit Answer
              </Button>
            ) : (
              <Button
                icon={<FeatherArrowRight />}
                onClick={handleNextQuestion}
              >
                {currentQuestion === questions.length - 1 ? 'Finish Quiz' : 'Next'}
              </Button>
            )}
          </div>
        </div>
      </div>
    </DialogLayout>
  );
};