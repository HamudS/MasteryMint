"use client";

import React from "react";
import { DialogLayout } from "../ui/layouts/DialogLayout";
import { IconButton } from "../ui/components/IconButton";
import { FeatherX } from "@subframe/core";
import { IconWithBackground } from "../ui/components/IconWithBackground";
import { FeatherBookmark } from "@subframe/core";
import { Button } from "../ui/components/Button";
import { FeatherPlay } from "@subframe/core";
import { FeatherLeaf, FeatherActivity, FeatherZap } from "@subframe/core";

interface SavedAudiosModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  savedAudios: Array<{
    id: string;
    title: string;
    duration: string;
    icon: string;
    variant: 'success' | 'neutral' | 'warning' | 'brand';
  }>;
  onPlayAudio: (title: string) => void;
}

export const SavedAudiosModal: React.FC<SavedAudiosModalProps> = ({
  open,
  onOpenChange,
  savedAudios,
  onPlayAudio
}) => {
  const getIcon = (iconName: string) => {
    switch (iconName) {
      case 'leaf': return <FeatherLeaf />;
      case 'activity': return <FeatherActivity />;
      case 'zap': return <FeatherZap />;
      default: return <FeatherLeaf />;
    }
  };

  const handleClose = () => {
    onOpenChange(false);
  };

  const handlePlay = (title: string) => {
    onPlayAudio(title);
    onOpenChange(false);
  };

  return (
    <DialogLayout open={open} onOpenChange={onOpenChange}>
      <div className="flex w-full max-w-2xl flex-col items-start gap-6 bg-default-background px-8 py-8">
        <div className="flex w-full items-center justify-between">
          <div className="flex items-center gap-4">
            <IconWithBackground size="large" icon={<FeatherBookmark />} />
            <span className="text-heading-2 font-heading-2 text-default-font">
              Saved Audio Lessons
            </span>
          </div>
          <IconButton
            variant="neutral-secondary"
            icon={<FeatherX />}
            onClick={handleClose}
          />
        </div>
        
        <div className="flex w-full flex-col items-start gap-4">
          {savedAudios.length === 0 ? (
            <div className="flex w-full flex-col items-center gap-4 py-12">
              <IconWithBackground 
                size="large" 
                variant="neutral" 
                icon={<FeatherBookmark />} 
              />
              <div className="flex flex-col items-center gap-2 text-center">
                <span className="text-heading-3 font-heading-3 text-default-font">
                  No Saved Lessons
                </span>
                <span className="text-body font-body text-subtext-color">
                  Bookmark audio lessons while listening to save them here
                </span>
              </div>
            </div>
          ) : (
            <div className="flex w-full flex-col items-start gap-3 max-h-96 overflow-y-auto">
              {savedAudios.map((audio) => (
                <div
                  key={audio.id}
                  className="flex w-full items-center gap-4 rounded-md border border-solid border-neutral-border bg-default-background px-4 py-4"
                >
                  <IconWithBackground 
                    variant={audio.variant}
                    icon={getIcon(audio.icon)} 
                  />
                  <div className="flex flex-col items-start flex-1">
                    <span className="text-body-bold font-body-bold text-default-font">
                      {audio.title}
                    </span>
                    <span className="text-caption font-caption text-subtext-color">
                      Duration: {audio.duration}
                    </span>
                  </div>
                  <Button
                    icon={<FeatherPlay />}
                    onClick={() => handlePlay(audio.title)}
                    size="small"
                  >
                    Play
                  </Button>
                </div>
              ))}
            </div>
          )}
          
          <div className="flex w-full items-center justify-end pt-4">
            <Button
              variant="neutral-secondary"
              onClick={handleClose}
            >
              Close
            </Button>
          </div>
        </div>
      </div>
    </DialogLayout>
  );
};