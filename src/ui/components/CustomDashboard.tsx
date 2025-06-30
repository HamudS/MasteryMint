"use client";

import React from "react";
import * as SubframeUtils from "../utils";
import { Avatar } from "./Avatar";
import { IconWithBackground } from "./IconWithBackground";
import { FeatherZap } from "@subframe/core";
import { FeatherFlame } from "@subframe/core";
import { FeatherClock } from "@subframe/core";
import { Button } from "./Button";
import { FeatherChevronRight } from "@subframe/core";
import { FeatherBookOpen } from "@subframe/core";
import { Progress } from "./Progress";
import { FeatherHeadphones } from "@subframe/core";
import { FeatherCalendar } from "@subframe/core";
import { FeatherSun } from "@subframe/core";

interface CustomDashboardRootProps
  extends React.HTMLAttributes<HTMLDivElement> {
  text?: React.ReactNode;
  text2?: React.ReactNode;
  text3?: React.ReactNode;
  text4?: React.ReactNode;
  text5?: React.ReactNode;
  text6?: React.ReactNode;
  text7?: React.ReactNode;
  text8?: React.ReactNode;
  text9?: React.ReactNode;
  text10?: React.ReactNode;
  text11?: React.ReactNode;
  text12?: React.ReactNode;
  text13?: React.ReactNode;
  text14?: React.ReactNode;
  text15?: React.ReactNode;
  text16?: React.ReactNode;
  text17?: React.ReactNode;
  onNavigateToStudy?: () => void;
  onNavigateToStudyModules?: () => void;
  onNavigateToFlashcards?: () => void;
  className?: string;
}

const CustomDashboardRoot = React.forwardRef<
  HTMLElement,
  CustomDashboardRootProps
>(function CustomDashboardRoot(
  {
    text,
    text2,
    text3,
    text4,
    text5,
    text6,
    text7,
    text8,
    text9,
    text10,
    text11,
    text12,
    text13,
    text14,
    text15,
    text16,
    text17,
    onNavigateToStudy,
    onNavigateToStudyModules,
    onNavigateToFlashcards,
    className,
    ...otherProps
  }: CustomDashboardRootProps,
  ref
) {
  const handleContinueLearning = () => {
    if (onNavigateToStudy) {
      onNavigateToStudy();
    }
  };

  const handleContinueAudio = () => {
    if (onNavigateToStudy) {
      onNavigateToStudy();
    }
  };

  const handleStartReview = () => {
    if (onNavigateToFlashcards) {
      onNavigateToFlashcards();
    }
  };

  const handleViewAll = () => {
    if (onNavigateToStudyModules) {
      onNavigateToStudyModules();
    }
  };

  return (
    <div
      className={SubframeUtils.twClassNames(
        "container max-w-none flex h-full w-full flex-col items-start gap-8 md:gap-12 bg-default-background py-6 md:py-12 pb-24 px-4 md:px-8",
        className
      )}
      ref={ref as any}
      {...otherProps}
    >
      <div className="flex w-full items-start gap-4 flex-col sm:flex-row">
        <div className="flex grow shrink-0 basis-0 flex-col items-start justify-center gap-1">
          {text ? (
            <span className="w-full text-heading-2 md:text-heading-1 font-heading-2 md:font-heading-1 text-default-font">
              {text}
            </span>
          ) : null}
          {text2 ? (
            <span className="text-body font-body text-subtext-color">
              {text2}
            </span>
          ) : null}
        </div>
        
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 w-full">
        <div className="flex flex-col items-center justify-center gap-2 rounded-md border border-solid border-neutral-border px-6 md:px-12 py-6 md:py-8">
          <div className="flex items-center gap-2">
            <IconWithBackground size="large" icon={<FeatherZap />} />
            {text3 ? (
              <span className="text-heading-2 md:text-heading-1 font-heading-2 md:font-heading-1 text-default-font">
                {text3}
              </span>
            ) : null}
          </div>
          {text4 ? (
            <span className="text-body font-body text-subtext-color text-center">
              {text4}
            </span>
          ) : null}
        </div>
        <div className="flex flex-col items-center justify-center gap-2 rounded-md border border-solid border-neutral-border px-6 md:px-12 py-6 md:py-8">
          <div className="flex items-center gap-2">
            <IconWithBackground
              variant="success"
              size="large"
              icon={<FeatherFlame />}
            />
            {text5 ? (
              <span className="text-heading-2 md:text-heading-1 font-heading-2 md:font-heading-1 text-default-font">
                {text5}
              </span>
            ) : null}
          </div>
          {text6 ? (
            <span className="text-body font-body text-subtext-color text-center">
              {text6}
            </span>
          ) : null}
        </div>
        <div className="flex flex-col items-center justify-center gap-2 rounded-md border border-solid border-neutral-border px-6 md:px-12 py-6 md:py-8">
          <div className="flex items-center gap-2">
            <IconWithBackground
              variant="warning"
              size="large"
              icon={<FeatherClock />}
            />
            {text7 ? (
              <span className="text-heading-2 md:text-heading-1 font-heading-2 md:font-heading-1 text-default-font">
                {text7}
              </span>
            ) : null}
          </div>
          {text8 ? (
            <span className="text-body font-body text-subtext-color text-center">
              {text8}
            </span>
          ) : null}
        </div>
      </div>
      
      <div className="flex w-full flex-col items-start gap-4">
        <div className="flex w-full items-center gap-2 flex-col sm:flex-row">
          {text9 ? (
            <span className="grow shrink-0 basis-0 text-heading-2 font-heading-2 text-default-font text-center sm:text-left">
              {text9}
            </span>
          ) : null}
          <Button
            variant="neutral-tertiary"
            iconRight={<FeatherChevronRight />}
            size="small"
            className="sm:size-medium"
            onClick={handleViewAll}
          >
            View all
          </Button>
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 w-full">
          <div className="flex flex-col items-start gap-4 rounded-md border border-solid border-neutral-border px-4 md:px-6 py-4 md:py-6">
            <div className="flex w-full items-start gap-4 flex-col sm:flex-row">
              <IconWithBackground size="large" icon={<FeatherBookOpen />} className="self-center sm:self-start" />
              <div className="flex grow shrink-0 basis-0 flex-col items-start gap-2 text-center sm:text-left">
                {text10 ? (
                  <span className="text-heading-3 font-heading-3 text-default-font">
                    {text10}
                  </span>
                ) : null}
                <Progress value={parseInt(String(text11).replace(/\D/g, '')) || 0} />
                {text11 ? (
                  <span className="text-body-bold font-body-bold text-brand-700">
                    {text11}
                  </span>
                ) : null}
              </div>
            </div>
            <Button 
              className="w-full sm:w-auto"
              onClick={handleContinueLearning}
            >
              Continue Learning
            </Button>
          </div>
          <div className="flex flex-col items-start gap-4 rounded-md border border-solid border-neutral-border px-4 md:px-6 py-4 md:py-6">
            <div className="flex w-full items-start gap-4 flex-col sm:flex-row">
              <IconWithBackground size="large" icon={<FeatherHeadphones />} className="self-center sm:self-start" />
              <div className="flex grow shrink-0 basis-0 flex-col items-start gap-2 text-center sm:text-left">
                {text12 ? (
                  <span className="text-heading-3 font-heading-3 text-default-font">
                    {text12}
                  </span>
                ) : null}
                <Progress value={parseInt(String(text13).replace(/\D/g, '')) || 0} />
                {text13 ? (
                  <span className="text-body-bold font-body-bold text-brand-700">
                    {text13}
                  </span>
                ) : null}
              </div>
            </div>
            <Button 
              className="w-full sm:w-auto"
              onClick={handleContinueAudio}
            >
              Continue Listening
            </Button>
          </div>
        </div>
      </div>
      
      <div className="flex w-full items-start gap-4 rounded-md bg-brand-50 px-4 md:px-8 py-6 md:py-8 flex-col sm:flex-row">
        <div className="flex grow shrink-0 basis-0 items-start gap-4 flex-col sm:flex-row text-center sm:text-left">
          <IconWithBackground size="large" icon={<FeatherCalendar />} className="self-center sm:self-start" />
          <div className="flex flex-col items-start gap-1">
            {text14 ? (
              <span className="text-heading-3 font-heading-3 text-default-font">
                {text14}
              </span>
            ) : null}
            {text15 ? (
              <span className="text-body font-body text-default-font">
                {text15}
              </span>
            ) : null}
          </div>
        </div>
        <Button 
          className="w-full sm:w-auto"
          onClick={handleStartReview}
        >
          Start Review
        </Button>
      </div>
      
      <div className="flex w-full items-start gap-4 rounded-md border border-solid border-neutral-border bg-neutral-50 px-4 md:px-8 py-6 md:py-8 flex-col sm:flex-row text-center sm:text-left">
        <IconWithBackground
          variant="neutral"
          size="large"
          icon={<FeatherSun />}
          className="self-center sm:self-start"
        />
        <div className="flex flex-col items-start gap-1">
          {text16 ? (
            <span className="text-heading-3 font-heading-3 text-default-font">
              {text16}
            </span>
          ) : null}
          {text17 ? (
            <span className="text-body font-body text-default-font">
              {text17}
            </span>
          ) : null}
        </div>
      </div>
    </div>
  );
});

export const CustomDashboard = CustomDashboardRoot;