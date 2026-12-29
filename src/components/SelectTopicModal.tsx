"use client";

import React, { useState } from "react";
import { DialogLayout } from "../ui/layouts/DialogLayout";
import { IconButton } from "../ui/components/IconButton";
import { FeatherX } from "@subframe/core";
import { IconWithBackground } from "../ui/components/IconWithBackground";
import { FeatherHelpCircle } from "@subframe/core";
import { Select } from "../ui/components/Select";
import { Button } from "../ui/components/Button";
import { FeatherPlay } from "@subframe/core";

interface SelectTopicModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onStartQuiz: (topic: string) => void;
}

export const SelectTopicModal: React.FC<SelectTopicModalProps> = ({
  open,
  onOpenChange,
  onStartQuiz
}) => {
  const [selectedTopic, setSelectedTopic] = useState("");

  const topics = [
    "Cell biology",
    "Genetics",
    "Evolution",
    "Chemical bond",
    "Solar System",
    "World War II",
    "Ottoman Empire",
    "Statistics",
    "Human brain",
    "Climate change"
  ];

  const handleStart = () => {
    if (selectedTopic) {
      onStartQuiz(selectedTopic);
      onOpenChange(false);
      setSelectedTopic("");
    }
  };

  const handleClose = () => {
    onOpenChange(false);
    setSelectedTopic("");
  };

  return (
    <DialogLayout open={open} onOpenChange={onOpenChange}>
      <div className="flex w-full max-w-md flex-col items-start gap-6 bg-default-background px-8 py-8">
        <div className="flex w-full items-center justify-between">
          <div className="flex items-center gap-4">
            <IconWithBackground size="large" icon={<FeatherHelpCircle />} />
            <span className="text-heading-2 font-heading-2 text-default-font">
              Select Topic
            </span>
          </div>
          <IconButton
            variant="neutral-secondary"
            icon={<FeatherX />}
            onClick={handleClose}
          />
        </div>
        
        <div className="flex w-full flex-col items-start gap-4">
          <Select
            label="Choose a topic for your quiz"
            value={selectedTopic}
            onValueChange={setSelectedTopic}
            placeholder="Select a topic..."
            className="w-full"
          >
            {topics.map((topic) => (
              <Select.Item key={topic} value={topic}>
                {topic}
              </Select.Item>
            ))}
          </Select>
          
          <div className="flex w-full items-center justify-end gap-2 pt-4">
            <Button
              variant="neutral-secondary"
              onClick={handleClose}
            >
              Cancel
            </Button>
            <Button
              icon={<FeatherPlay />}
              onClick={handleStart}
              disabled={!selectedTopic}
            >
              Start Quiz
            </Button>
          </div>
        </div>
      </div>
    </DialogLayout>
  );
};