"use client";

import React, { useState } from "react";
import { DialogLayout } from "../ui/layouts/DialogLayout";
import { IconButton } from "../ui/components/IconButton";
import { FeatherX } from "@subframe/core";
import { IconWithBackground } from "../ui/components/IconWithBackground";
import { FeatherZap } from "@subframe/core";
import { TextField } from "../ui/components/TextField";
import { Select } from "../ui/components/Select";
import { Button } from "../ui/components/Button";
import { FeatherSave } from "@subframe/core";
import { RadioGroup } from "../ui/components/RadioGroup";

interface GenerateQuizModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onGenerateQuiz: (quiz: {
    topic: string;
    difficulty: string;
    questionCount: number;
  }) => void;
}

export const GenerateQuizModal: React.FC<GenerateQuizModalProps> = ({
  open,
  onOpenChange,
  onGenerateQuiz
}) => {
  const [topic, setTopic] = useState("");
  const [difficulty, setDifficulty] = useState("medium");
  const [questionCount, setQuestionCount] = useState("10");

  const handleGenerate = () => {
    if (topic.trim()) {
      onGenerateQuiz({
        topic: topic.trim(),
        difficulty,
        questionCount: parseInt(questionCount)
      });
      onOpenChange(false);
      // Reset form
      setTopic("");
      setDifficulty("medium");
      setQuestionCount("10");
    }
  };

  const handleClose = () => {
    onOpenChange(false);
  };

  return (
    <DialogLayout open={open} onOpenChange={onOpenChange}>
      <div className="flex w-full max-w-lg flex-col items-start gap-6 bg-default-background px-8 py-8">
        <div className="flex w-full items-center justify-between">
          <div className="flex items-center gap-4">
            <IconWithBackground size="large" icon={<FeatherZap />} />
            <span className="text-heading-2 font-heading-2 text-default-font">
              Generate Quiz
            </span>
          </div>
          <IconButton
            variant="neutral-secondary"
            icon={<FeatherX />}
            onClick={handleClose}
          />
        </div>
        
        <div className="flex w-full flex-col items-start gap-6">
          <TextField
            label="Topic"
            className="w-full"
          >
            <TextField.Input
              placeholder="Enter quiz topic..."
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
            />
          </TextField>
          
          <RadioGroup
            label="Difficulty Level"
            value={difficulty}
            onValueChange={setDifficulty}
          >
            <RadioGroup.Option value="easy" label="Easy" />
            <RadioGroup.Option value="medium" label="Medium" />
            <RadioGroup.Option value="hard" label="Hard" />
          </RadioGroup>
          
          <Select
            label="Number of Questions"
            value={questionCount}
            onValueChange={setQuestionCount}
            className="w-full"
          >
            <Select.Item value="5">5 Questions</Select.Item>
            <Select.Item value="10">10 Questions</Select.Item>
            <Select.Item value="15">15 Questions</Select.Item>
            <Select.Item value="20">20 Questions</Select.Item>
          </Select>
          
          <div className="flex w-full items-center justify-end gap-2 pt-4">
            <Button
              variant="neutral-secondary"
              onClick={handleClose}
            >
              Cancel
            </Button>
            <Button
              icon={<FeatherSave />}
              onClick={handleGenerate}
              disabled={!topic.trim()}
            >
              Generate Quiz
            </Button>
          </div>
        </div>
      </div>
    </DialogLayout>
  );
};