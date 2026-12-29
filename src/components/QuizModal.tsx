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
import { WhyNote } from "./WhyNote";
import { QuizQuestion } from "../types/database";

interface QuizModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  questions: QuizQuestion[];
  onQuizComplete?: (answers: number[], seconds: number) => void;
}

export const QuizModal: React.FC<QuizModalProps> = ({
  open,
  onOpenChange,
  questions,
  onQuizComplete
}) => {
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [selectedAnswers, setSelectedAnswers] = useState<boolean[]>([false, false, false, false]);
  const [showAnswer, setShowAnswer] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [userAnswers, setUserAnswers] = useState<number[]>([]);
  const [startTime, setStartTime] = useState<number>(0);
  const [finished, setFinished] = useState(false);

  // Start from the first question each time the quiz opens
  useEffect(() => {
    if (!open) return;
    setStartTime(Date.now());
    setCurrentQuestion(0);
    setUserAnswers([]);
    setSelectedAnswers([false, false, false, false]);
    setShowAnswer(false);
    setFinished(false);
  }, [open, questions]);

  const score = questions.filter((question, index) => userAnswers[index] === question.correctAnswer).length;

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
      onQuizComplete?.(userAnswers, timeSpent);
      setFinished(true);
    }
  };

  const handleFullscreenToggle = () => {
    setIsFullscreen(!isFullscreen);
  };

  const handleClose = () => {
    onOpenChange(false);
    setIsFullscreen(false);
  };

  if (questions.length === 0 || finished) {
    return (
      <DialogLayout open={open} onOpenChange={onOpenChange}>
        <div className="flex h-full w-full flex-col items-center gap-6 bg-default-background px-8 py-8">
          <div className="flex flex-col items-center gap-4 text-center">
            <IconWithBackground
              size="large"
              variant={finished ? "success" : "neutral"}
              icon={finished ? <FeatherCheck /> : <FeatherHelpCircle />}
            />
            <span className="text-heading-2 font-heading-2 text-default-font">
              {finished ? `You got ${score} of ${questions.length} right` : "No questions yet"}
            </span>
            <span className="text-body font-body text-subtext-color">
              {finished
                ? score === questions.length
                  ? "Every answer was correct."
                  : "Review your answers or take the quiz again to improve your score."
                : "Make a study module or generate a quiz first."}
            </span>
            <Button onClick={handleClose}>Done</Button>
          </div>
        </div>
      </DialogLayout>
    );
  }

  const currentQuizData = questions[currentQuestion];

  return (
    <DialogLayout open={open} onOpenChange={onOpenChange}>
      <div className={`flex h-full w-full flex-col items-center gap-6 bg-default-background px-4 md:px-8 py-8 ${
        isFullscreen ? 'fixed inset-0 z-50 overflow-y-auto' : ''
      }`}>
        <div className="flex w-full max-w-[768px] items-center justify-between">
          <Badge variant="neutral" icon={<FeatherHelpCircle />}>
            Question {currentQuestion + 1} of {questions.length}
          </Badge>
          <div className="flex items-center gap-2">
            <IconButton
              variant="neutral-secondary"
              icon={<FeatherMaximize2 />}
              aria-label="Full screen"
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
          <div className="flex w-full flex-col items-start gap-6 rounded-lg border border-solid border-neutral-border bg-neutral-50 px-4 md:px-8 py-6 md:py-12">
            <div className="flex w-full items-start gap-4">
              <IconWithBackground size="large" icon={<FeatherSun />} />
              <span className="text-heading-3 font-heading-3 text-default-font">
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
                  icon={selectedAnswers[currentQuizData.correctAnswer] ? <FeatherCheck /> : <FeatherX />}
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
            {showAnswer && <WhyNote text={currentQuizData.explanation} />}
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