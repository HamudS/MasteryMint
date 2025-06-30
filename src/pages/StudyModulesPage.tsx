import React, { useState } from "react";
import { TextField } from "../ui/components/TextField";
import { ToggleGroup } from "../ui/components/ToggleGroup";
import { Badge } from "../ui/components/Badge";
import { IconWithBackground } from "../ui/components/IconWithBackground";
import { Button } from "../ui/components/Button";
import { StudyModuleCard } from "../components/StudyModuleCard";
import { Loader } from "../ui/components/Loader";
import { Alert } from "../ui/components/Alert";
import {
  FeatherSearch,
  FeatherSparkles,
  FeatherDna,
  FeatherEye,
  FeatherFlower,
  FeatherActivity,
  FeatherAlertCircle,
} from "@subframe/core";
import { useStudyModules } from "../hooks/useStudyModules";
import { NavigationProps } from "../types";

interface StudyModulesPageProps extends NavigationProps {}

export const StudyModulesPage: React.FC<StudyModulesPageProps> = ({
  onNavigate,
}) => {
  const [searchValue, setSearchValue] = useState("");
  const [filterValue, setFilterValue] = useState("");
  const { studyModules, loading, error, refetch } = useStudyModules();

  const handleNavigateToStudy = (moduleId: string) => {
    if (onNavigate) {
      sessionStorage.setItem("studyModuleId", moduleId);
      onNavigate("study");
    }
  };

  const handlePreview = (topic: string) => {
    // This function can be adjusted to create a preview, for now, it navigates
    const module = studyModules.find(
      (m) => m.title.toLowerCase().includes(topic.toLowerCase())
    );
    if (module) {
      handleNavigateToStudy(module.id);
    }
  };

  // Filter modules based on search and filter
  const filteredModules = studyModules.filter((module) => {
    const matchesSearch =
      module.title.toLowerCase().includes(searchValue.toLowerCase()) ||
      module.description?.toLowerCase().includes(searchValue.toLowerCase());

    if (!matchesSearch) return false;

    switch (filterValue) {
      case "in-progress":
        return module.status === "in-progress";
      case "completed":
        return module.status === "completed";
      default:
        return true;
    }
  });

  if (loading) {
    return (
      <div className="flex h-full w-full items-center justify-center bg-default-background">
        <div className="flex flex-col items-center gap-4">
          <Loader size="large" />
          <span className="text-body font-body text-subtext-color">
            Loading your study modules...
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
          title="Error Loading Study Modules"
          description={error}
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
      <div className="flex w-full items-center gap-2 flex-col lg:flex-row">
        <span className="grow shrink-0 basis-0 text-heading-2 font-heading-2 text-default-font text-center lg:text-left">
          Study Modules
        </span>
        <div className="flex flex-col sm:flex-row gap-4 w-full lg:w-auto">
          <TextField
            className="h-auto w-full sm:w-64 flex-none"
            variant="filled"
            label=""
            helpText=""
            icon={<FeatherSearch />}
          >
            <TextField.Input
              placeholder="Search modules..."
              value={searchValue}
              onChange={(event: React.ChangeEvent<HTMLInputElement>) => {
                setSearchValue(event.target.value);
              }}
            />
          </TextField>
          <ToggleGroup
            value={filterValue}
            onValueChange={setFilterValue}
            className="w-full sm:w-auto"
          >
            <ToggleGroup.Item icon={null} value="">
              All
            </ToggleGroup.Item>
            <ToggleGroup.Item icon={null} value="in-progress">
              In Progress
            </ToggleGroup.Item>
            <ToggleGroup.Item icon={null} value="completed">
              Completed
            </ToggleGroup.Item>
          </ToggleGroup>
        </div>
      </div>

      <div className="flex w-full flex-col items-start gap-6">
        <div className="flex w-full items-center gap-2 flex-col sm:flex-row">
          <span className="text-heading-3 font-heading-3 text-default-font">
            Your Study Modules
          </span>
          <Badge variant="neutral">{filteredModules.length} modules</Badge>
        </div>

        {filteredModules.length === 0 ? (
          <div className="flex w-full flex-col items-center gap-4 py-12 rounded-md border border-solid border-neutral-border bg-neutral-50">
            <IconWithBackground
              size="large"
              variant="neutral"
              icon={<FeatherSparkles />}
            />
            <div className="flex flex-col items-center gap-2 text-center">
              <span className="text-heading-3 font-heading-3 text-default-font">
                {studyModules.length === 0
                  ? "No Study Modules Yet"
                  : "No Modules Match Your Search"}
              </span>
              <span className="text-body font-body text-subtext-color">
                {studyModules.length === 0
                  ? "Create your first study module by asking a question or uploading a document"
                  : "Try adjusting your search or filter criteria"}
              </span>
            </div>
            {studyModules.length === 0 && (
              <Button onClick={() => onNavigate?.("home")}>
                Create Study Module
              </Button>
            )}
          </div>
        ) : (
          <div className="flex w-full flex-col items-start gap-4">
            {filteredModules.map((module) => (
              <StudyModuleCard
                key={module.id}
                module={{
                  id: module.id,
                  title: module.title,
                  description:
                    module.description ||
                    `Last accessed ${new Date(
                      module.updated_at
                    ).toLocaleDateString()}`,
                  progress: module.progress,
                  status: module.status,
                  lastAccessed: new Date(
                    module.updated_at
                  ).toLocaleDateString(),
                  icon: "leaf", // Default icon, could be stored in content
                  variant:
                    module.status === "completed"
                      ? "success"
                      : module.status === "in-progress"
                      ? "warning"
                      : "neutral",
                }}
                onNavigateToStudy={handleNavigateToStudy}
              />
            ))}
          </div>
        )}
      </div>

      <div className="flex w-full flex-col items-start gap-6">
        <div className="flex w-full items-center gap-2 flex-col sm:flex-row">
          <span className="text-heading-3 font-heading-3 text-default-font">
            Recommended for You
          </span>
          <IconWithBackground icon={<FeatherSparkles />} />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 w-full">
          <div className="flex flex-col items-start gap-4 rounded-md border border-solid border-neutral-border bg-default-background px-4 md:px-6 py-4 md:py-6">
            <div className="flex w-full items-start justify-between">
              <IconWithBackground size="large" icon={<FeatherDna />} />
              <Badge variant="warning">New</Badge>
            </div>
            <div className="flex w-full flex-col items-start gap-2">
              <span className="text-heading-3 font-heading-3 text-default-font">
                Genetics Fundamentals
              </span>
              <span className="text-body font-body text-subtext-color">
                Based on your completed modules
              </span>
              <Button
                variant="brand-tertiary"
                icon={<FeatherEye />}
                onClick={() => handlePreview("Genetics Fundamentals")}
                className="w-full sm:w-auto"
              >
                Preview
              </Button>
            </div>
          </div>
          <div className="flex flex-col items-start gap-4 rounded-md border border-solid border-neutral-border bg-default-background px-4 md:px-6 py-4 md:py-6">
            <div className="flex w-full items-start justify-between">
              <IconWithBackground
                variant="success"
                size="large"
                icon={<FeatherFlower />}
              />
              <Badge>Based on interests</Badge>
            </div>
            <div className="flex w-full flex-col items-start gap-2">
              <span className="text-heading-3 font-heading-3 text-default-font">
                Plant Reproduction
              </span>
              <span className="text-body font-body text-subtext-color">
                Related to your study topics
              </span>
              <Button
                variant="brand-tertiary"
                icon={<FeatherEye />}
                onClick={() => handlePreview("Plant Reproduction")}
                className="w-full sm:w-auto"
              >
                Preview
              </Button>
            </div>
          </div>
          <div className="flex flex-col items-start gap-4 rounded-md border border-solid border-neutral-border bg-default-background px-4 md:px-6 py-4 md:py-6">
            <div className="flex w-full items-start justify-between">
              <IconWithBackground
                variant="warning"
                size="large"
                icon={<FeatherActivity />}
              />
              <Badge>Popular</Badge>
            </div>
            <div className="flex w-full flex-col items-start gap-2">
              <span className="text-heading-3 font-heading-3 text-default-font">
                Cellular Respiration
              </span>
              <span className="text-body font-body text-subtext-color">
                Pairs well with your current studies
              </span>
              <Button
                variant="brand-tertiary"
                icon={<FeatherEye />}
                onClick={() => handlePreview("Cellular Respiration")}
                className="w-full sm:w-auto"
              >
                Preview
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};