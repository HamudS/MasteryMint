import React, { useEffect } from "react";
import { Dialog } from "../ui/components/Dialog";
import { Button } from "../ui/components/Button";
import { useAudioPlayer } from "../contexts/AudioContext";
import { Progress } from "../ui/components/Progress";
import {
  FeatherPlay,
  FeatherPause,
  FeatherBookmark,
  FeatherRewind,
  FeatherFastForward,
} from "@subframe/core";

interface Track {
  id: string;
  src: string;
  title: string;
}

interface AudioPlayerModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  trackToPlay: Track | null; // <-- NEW PROP
  onBookmark: (lessonTitle: string) => void;
}

const formatTime = (timeInSeconds: number) => {
  if (isNaN(timeInSeconds) || timeInSeconds < 0) return "00:00";
  const minutes = Math.floor(timeInSeconds / 60);
  const seconds = Math.floor(timeInSeconds % 60);
  return `${minutes.toString().padStart(2, "0")}:${seconds
    .toString()
    .padStart(2, "0")}`;
};

export const AudioPlayerModal: React.FC<AudioPlayerModalProps> = ({
  open,
  onOpenChange,
  trackToPlay,
  onBookmark,
}) => {
  const {
    currentTrack,
    isPlaying,
    play, // Get the play function
    pause,
    resume,
    duration,
    currentTime,
    seek,
  } = useAudioPlayer();

  // --- NEW useEffect to synchronize playback ---
  useEffect(() => {
    // When the modal is open and it receives a new track to play...
    if (open && trackToPlay && trackToPlay.id !== currentTrack?.id) {
      play(trackToPlay);
    }
  }, [open, trackToPlay, currentTrack, play]);

  const handleOpenChange = (isOpen: boolean) => {
    if (!isOpen) {
      pause();
    }
    onOpenChange(isOpen);
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    seek(Number(e.target.value));
  };

  const seekForward = () => seek(Math.min(currentTime + 10, duration));
  const seekBackward = () => seek(Math.max(currentTime - 10, 0));

  const progressPercent = duration > 0 ? (currentTime / duration) * 100 : 0;

  // The modal will only render meaningful content if a track is actually loaded in the context
  if (!open || !currentTrack) {
    return null;
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <Dialog.Content className="p-0 overflow-hidden">
        <div className="p-6 flex flex-col items-center gap-4 w-full">

          <div className="flex flex-col items-center gap-1 text-center">
            <span className="text-heading-3 font-heading-3 text-default-font">
              {currentTrack.title}
            </span>
            <span className="text-body font-body text-subtext-color">
              MasteryMint Audio
            </span>
          </div>

          <div className="w-full flex flex-col gap-1">
            <div className="relative h-2">
              <Progress
                value={progressPercent}
                className="absolute top-0 left-0 w-full h-full"
              />
              <input
                type="range"
                min="0"
                max={duration}
                value={currentTime}
                onChange={handleSeek}
                className="absolute top-0 left-0 w-full h-full appearance-none cursor-pointer bg-transparent"
                style={{ background: "transparent" }}
              />
            </div>
            <div className="flex justify-between text-caption font-caption text-subtext-color">
              <span>{formatTime(currentTime)}</span>
              <span>{formatTime(duration)}</span>
            </div>
          </div>

          <div className="w-full flex items-center justify-center gap-4">
            <Button
              variant="neutral-tertiary"
              size="large"
              icon={<FeatherRewind />}
              onClick={seekBackward}
            />

            {isPlaying ? (
              <Button
                variant="brand-primary"
                size="large"
                icon={<FeatherPause />}
                onClick={pause}
              />
            ) : (
              <Button
                variant="brand-primary"
                size="large"
                icon={<FeatherPlay />}
                onClick={resume}
              />
            )}

            <Button
              variant="neutral-tertiary"
              size="large"
              icon={<FeatherFastForward />}
              onClick={seekForward}
            />
          </div>
        </div>

        <div className="p-4 bg-neutral-50 border-t border-neutral-border w-full">
          <Button
            variant="neutral-secondary"
            icon={<FeatherBookmark />}
            onClick={() => onBookmark(currentTrack.title)}
            className="w-full"
          >
            Save Lesson
          </Button>
        </div>
      </Dialog.Content>
    </Dialog>
  );
};
