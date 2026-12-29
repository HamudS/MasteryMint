import React, { useEffect, useState } from "react";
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

import { WhyNote } from "./WhyNote";
import { Quiz } from "../types/database";

interface ViewQuestionsModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  quiz: Quiz | null;
}

export const ViewQuestionsModal: React.FC<ViewQuestionsModalProps> = ({
  open,
  onOpenChange,
  quiz
}) => {
  const [currentQuestion, setCurrentQuestion] = useState(0);

  useEffect(() => {
    if (open) setCurrentQuestion(0);
  }, [open, quiz?.id]);

  const questions = (quiz?.questions ?? []).map((question, index) => ({
    ...question,
    userAnswer: quiz?.answers?.[index]
  }));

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

  if (!quiz || questions.length === 0) return null;

  const currentQ = questions[currentQuestion];
  const isCorrect = currentQ.userAnswer === currentQ.correctAnswer;
  const correctCount = questions.filter(q => q.userAnswer === q.correctAnswer).length;
  const score = Math.round((correctCount / questions.length) * 100);

  return (
    <DialogLayout open={open} onOpenChange={onOpenChange}>
      <div className="flex w-full max-w-4xl flex-col items-start gap-6 bg-default-background px-4 md:px-8 py-8">
        <div className="flex w-full items-center justify-between">
          <div className="flex items-center gap-4">
            <IconWithBackground size="large" icon={<FeatherBookOpen />} />
            <div className="flex flex-col items-start gap-1">
              <span className="text-heading-2 font-heading-2 text-default-font">
                {quiz.title}: your answers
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
                            <Badge variant="success">Correct</Badge>
                          )}
                          {isUserAnswer && !isCorrectAnswer && (
                            <Badge variant="error">Your Answer</Badge>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
                <WhyNote text={currentQ.explanation} />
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