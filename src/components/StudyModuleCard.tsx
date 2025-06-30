import React from "react";
import { IconWithBackground } from "../ui/components/IconWithBackground";
import { Button } from "../ui/components/Button";
import { Progress } from "../ui/components/Progress";
import { Badge } from "../ui/components/Badge";
import {
  FeatherPlay,
  FeatherRotateCcw,
  FeatherLeaf,
  FeatherAtom,
  FeatherZap,
  FeatherBook,
  FeatherActivity
} from "@subframe/core";
import { StudyModule } from "../types";

interface StudyModuleCardProps {
  module: StudyModule;
  onResume?: () => void;
  onReview?: () => void;
  onNavigateToStudy?: (moduleId: string) => void;
}

const getIcon = (iconName: string) => {
  switch (iconName) {
    case "leaf":
      return <FeatherLeaf />;
    case "atom":
      return <FeatherAtom />;
    case "zap":
      return <FeatherZap />;
    case "book":
      return <FeatherBook />;
    case "activity":
      return <FeatherActivity />;
    default:
      return <FeatherLeaf />;
  }
};

export const StudyModuleCard: React.FC<StudyModuleCardProps> = ({
  module,
  onResume,
  onReview,
  onNavigateToStudy
}) => {
  const isCompleted = module.status === "completed";
  
  const handleButtonClick = () => {
    if (onNavigateToStudy) {
      onNavigateToStudy(module.id);
    } else if (isCompleted && onReview) {
      onReview();
    } else if (!isCompleted && onResume) {
      onResume();
    }
  };
  
  return (
    <div className="flex w-full items-center gap-4 rounded-md border border-solid border-neutral-border bg-default-background px-4 md:px-6 py-4 md:py-6 flex-col sm:flex-row">
      <IconWithBackground
        variant={module.variant}
        size="large"
        icon={getIcon(module.icon)}
        className="self-center sm:self-start"
      />
      <div className="flex grow shrink-0 basis-0 flex-col items-start gap-4 w-full">
        <div className="flex w-full items-start justify-between flex-col sm:flex-row gap-4">
          <div className="flex flex-col items-start gap-1 text-center sm:text-left w-full sm:w-auto">
            <span className="text-heading-3 font-heading-3 text-default-font">
              {module.title}
            </span>
            <span className="text-body font-body text-subtext-color">
              {module.description}
            </span>
          </div>
          <Button
            icon={isCompleted ? <FeatherRotateCcw /> : <FeatherPlay />}
            onClick={handleButtonClick}
            className="w-full sm:w-auto"
          >
            {isCompleted ? "Review" : "Resume"}
          </Button>
        </div>
        <div className="flex w-full items-center gap-4 flex-col sm:flex-row">
          <Progress className="grow" value={module.progress} />
          <Badge variant={isCompleted ? "success" : "neutral"}>
            {isCompleted ? "Completed" : module.progress > 0 ? "In Progress" : "Not Started"}
          </Badge>
        </div>
      </div>
    </div>
  );
};