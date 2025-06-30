"use client";

import React, { useState } from "react";
import { DialogLayout } from "../ui/layouts/DialogLayout";
import { IconButton } from "../ui/components/IconButton";
import { FeatherX } from "@subframe/core";
import { TextField } from "../ui/components/TextField";
import { TextArea } from "../ui/components/TextArea";
import { Button } from "../ui/components/Button";
import { FeatherSave } from "@subframe/core";
import { IconWithBackground } from "../ui/components/IconWithBackground";
import { FeatherHeadphones } from "@subframe/core";
import { CheckboxCard } from "../ui/components/CheckboxCard";
import { Badge } from "../ui/components/Badge";
import { AudioLesson } from "../types/database";

interface CreatePlaylistModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onPlaylistCreated?: (playlist: {
    name: string;
    description: string;
    selectedLessons: string[];
  }) => void;
  audioLessons: AudioLesson[];
}

export const CreatePlaylistModal: React.FC<CreatePlaylistModalProps> = ({
  open,
  onOpenChange,
  onPlaylistCreated,
  audioLessons
}) => {
  const [playlistName, setPlaylistName] = useState("");
  const [description, setDescription] = useState("");
  const [selectedLessons, setSelectedLessons] = useState<string[]>([]);

  const handleLessonToggle = (lessonId: string) => {
    setSelectedLessons(prev => 
      prev.includes(lessonId) 
        ? prev.filter(id => id !== lessonId)
        : [...prev, lessonId]
    );
  };

  const handleSave = () => {
    if (playlistName.trim() && selectedLessons.length > 0) {
      const playlistData = {
        name: playlistName.trim(),
        description: description.trim(),
        selectedLessons
      };
      
      if (onPlaylistCreated) {
        onPlaylistCreated(playlistData);
      }
      
      onOpenChange(false);
      // Reset form
      setPlaylistName("");
      setDescription("");
      setSelectedLessons([]);
    }
  };

  const handleClose = () => {
    onOpenChange(false);
  };

  const getTotalDuration = () => {
    const selectedLessonData = audioLessons.filter(lesson => selectedLessons.includes(lesson.id));
    const totalSeconds = selectedLessonData.reduce((total, lesson) => {
      return total + lesson.duration;
    }, 0);
    
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    
    if (hours > 0) {
      return `${hours}h ${minutes}m`;
    }
    return `${minutes}m`;
  };

  const formatDuration = (seconds: number): string => {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
  };

  return (
    <DialogLayout open={open} onOpenChange={onOpenChange}>
      <div className="flex h-full w-full max-w-4xl flex-col items-start gap-6 bg-default-background px-8 py-8">
        <div className="flex w-full items-center justify-between">
          <div className="flex items-center gap-4">
            <IconWithBackground size="large" icon={<FeatherHeadphones />} />
            <span className="text-heading-2 font-heading-2 text-default-font">
              Create Playlist
            </span>
          </div>
          <IconButton
            variant="neutral-secondary"
            icon={<FeatherX />}
            onClick={handleClose}
          />
        </div>
        
        <div className="flex w-full flex-col items-start gap-6">
          {/* Playlist Information */}
          <div className="flex w-full flex-col items-start gap-4 rounded-lg border border-solid border-neutral-border bg-neutral-50 px-6 py-6">
            <span className="text-heading-3 font-heading-3 text-default-font">
              Playlist Information
            </span>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 w-full">
              <TextField
                label="Playlist Name"
                className="w-full"
              >
                <TextField.Input
                  placeholder="Enter playlist name..."
                  value={playlistName}
                  onChange={(e) => setPlaylistName(e.target.value)}
                />
              </TextField>
              <div className="flex flex-col gap-2">
                <span className="text-caption-bold font-caption-bold text-default-font">
                  Selected Lessons
                </span>
                <div className="flex items-center gap-2">
                  <Badge variant="neutral">
                    {selectedLessons.length} lessons
                  </Badge>
                  {selectedLessons.length > 0 && (
                    <Badge variant="success">
                      {getTotalDuration()}
                    </Badge>
                  )}
                </div>
              </div>
            </div>
            <TextArea
              label="Description (Optional)"
              className="w-full"
            >
              <TextArea.Input
                placeholder="Describe this playlist..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </TextArea>
          </div>
          
          {/* Available Lessons */}
          <div className="flex w-full flex-col items-start gap-4">
            <span className="text-heading-3 font-heading-3 text-default-font">
              Select Lessons
            </span>
            
            {audioLessons.length === 0 ? (
              <div className="flex w-full flex-col items-center gap-4 py-12 rounded-md border border-solid border-neutral-border bg-neutral-50">
                <IconWithBackground 
                  size="large" 
                  variant="neutral" 
                  icon={<FeatherHeadphones />} 
                />
                <div className="flex flex-col items-center gap-2 text-center">
                  <span className="text-heading-3 font-heading-3 text-default-font">
                    No Audio Lessons Available
                  </span>
                  <span className="text-body font-body text-subtext-color">
                    Create some audio lessons first to add them to playlists
                  </span>
                </div>
              </div>
            ) : (
              <div className="flex w-full flex-col items-start gap-3 max-h-96 overflow-y-auto">
                {audioLessons.map((lesson) => (
                  <CheckboxCard
                    key={lesson.id}
                    checked={selectedLessons.includes(lesson.id)}
                    onCheckedChange={() => handleLessonToggle(lesson.id)}
                    className="w-full"
                  >
                    <div className="flex w-full items-center justify-between">
                      <div className="flex items-center gap-4">
                        <IconWithBackground 
                          variant="success"
                          icon={<FeatherHeadphones />} 
                        />
                        <div className="flex flex-col items-start">
                          <span className="text-body-bold font-body-bold text-default-font">
                            {lesson.title}
                          </span>
                          <span className="text-caption font-caption text-subtext-color">
                            Duration: {formatDuration(lesson.duration)}
                          </span>
                        </div>
                      </div>
                      <Badge variant={lesson.progress === 100 ? 'success' : lesson.progress > 0 ? 'warning' : 'neutral'}>
                        {lesson.progress === 100 ? 'Completed' : lesson.progress > 0 ? `${lesson.progress}%` : 'Not Started'}
                      </Badge>
                    </div>
                  </CheckboxCard>
                ))}
              </div>
            )}
          </div>
          
          {/* Actions */}
          <div className="flex w-full items-center justify-between border-t border-solid border-neutral-border pt-6">
            <span className="text-caption font-caption text-subtext-color">
              {selectedLessons.length === 0 ? 'Select at least one lesson to create a playlist.' : `${selectedLessons.length} lessons selected (${getTotalDuration()} total)`}
            </span>
            <div className="flex items-center gap-2">
              <Button
                variant="neutral-secondary"
                onClick={handleClose}
              >
                Cancel
              </Button>
              <Button
                icon={<FeatherSave />}
                onClick={handleSave}
                disabled={!playlistName.trim() || selectedLessons.length === 0}
              >
                Create Playlist
              </Button>
            </div>
          </div>
        </div>
      </div>
    </DialogLayout>
  );
};