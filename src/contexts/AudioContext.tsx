import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { speechSeconds, splitSentences } from "../services/material/generate";

// Reads lessons aloud with the browser's own voice, one sentence at a time,
// so pausing and skipping work the same in every browser.

export interface Track {
  id: string;
  text: string;
  title: string;
}

interface AudioPlayerContextType {
  supported: boolean;
  currentTrack: Track | null;
  isPlaying: boolean;
  duration: number;
  currentTime: number;
  rate: number;
  /** Plays a lesson. Lessons in `next` follow it. */
  play: (track: Track, next?: Track[]) => void;
  pause: () => void;
  resume: () => void;
  seek: (time: number) => void;
  setRate: (rate: number) => void;
}

const AudioPlayerContext = createContext<AudioPlayerContextType | undefined>(undefined);

interface Piece {
  text: string;
  start: number;
  length: number;
}

const toPieces = (text: string): Piece[] => {
  let start = 0;
  return text
    .split(/\n+/)
    .flatMap(splitSentences)
    .map((sentence) => {
      const piece = { text: sentence, start, length: speechSeconds(sentence) };
      start += piece.length;
      return piece;
    });
};

const supported = typeof window !== "undefined" && "speechSynthesis" in window && "SpeechSynthesisUtterance" in window;

export const AudioProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [currentTrack, setCurrentTrack] = useState<Track | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [duration, setDuration] = useState(0);
  const [currentTime, setCurrentTime] = useState(0);
  const [rate, setRateState] = useState(1);
  const pieces = useRef<Piece[]>([]);
  const position = useRef(0);
  const queue = useRef<Track[]>([]);
  const rateRef = useRef(1);
  const run = useRef(0); // changes whenever speech restarts, so old callbacks are ignored
  const speaking = useRef<SpeechSynthesisUtterance | null>(null);

  const stop = useCallback(() => {
    run.current += 1;
    speaking.current = null;
    if (supported) window.speechSynthesis.cancel();
  }, []);

  const start = useCallback(
    (track: Track) => {
      pieces.current = toPieces(track.text);
      position.current = 0;
      const last = pieces.current[pieces.current.length - 1];
      setDuration(last ? last.start + last.length : 0);
      setCurrentTime(0);
      setCurrentTrack(track);
    },
    []
  );

  const speakFrom = useCallback(
    (index: number) => {
      stop();
      const mine = run.current;
      const speakNext = (at: number) => {
        if (mine !== run.current) return;
        const piece = pieces.current[at];
        if (!piece) {
          const next = queue.current.shift();
          if (next) {
            start(next);
            speakNext(0);
          } else {
            position.current = 0;
            setIsPlaying(false);
            setCurrentTime(0);
          }
          return;
        }
        position.current = at;
        setCurrentTime(piece.start);
        const utterance = new SpeechSynthesisUtterance(piece.text);
        utterance.lang = "en-US";
        utterance.rate = rateRef.current;
        utterance.onend = () => speakNext(at + 1);
        utterance.onerror = () => {
          if (mine === run.current) setIsPlaying(false);
        };
        speaking.current = utterance;
        window.speechSynthesis.speak(utterance);
      };
      setIsPlaying(true);
      speakNext(index);
    },
    [start, stop]
  );

  const play = useCallback(
    (track: Track, next: Track[] = []) => {
      if (!supported) return;
      queue.current = [...next];
      start(track);
      speakFrom(0);
    },
    [speakFrom, start]
  );

  const pause = useCallback(() => {
    stop();
    setIsPlaying(false);
  }, [stop]);

  const resume = useCallback(() => {
    if (supported && pieces.current.length > 0) speakFrom(position.current);
  }, [speakFrom]);

  const seek = useCallback(
    (time: number) => {
      let index = 0;
      pieces.current.forEach((piece, at) => {
        if (piece.start <= time) index = at;
      });
      position.current = index;
      setCurrentTime(pieces.current[index]?.start ?? 0);
      if (speaking.current) speakFrom(index);
    },
    [speakFrom]
  );

  const setRate = useCallback(
    (next: number) => {
      rateRef.current = next;
      setRateState(next);
      if (speaking.current) speakFrom(position.current);
    },
    [speakFrom]
  );

  // Move the clock between sentences.
  useEffect(() => {
    if (!isPlaying) return;
    const timer = window.setInterval(() => {
      setCurrentTime((time) => {
        const piece = pieces.current[position.current];
        return piece ? Math.min(time + rateRef.current * 0.5, piece.start + piece.length) : time;
      });
    }, 500);
    return () => window.clearInterval(timer);
  }, [isPlaying]);

  useEffect(() => {
    window.addEventListener("pagehide", stop);
    return () => {
      window.removeEventListener("pagehide", stop);
      stop();
    };
  }, [stop]);

  const value = useMemo(
    () => ({ supported, currentTrack, isPlaying, duration, currentTime, rate, play, pause, resume, seek, setRate }),
    [currentTrack, isPlaying, duration, currentTime, rate, play, pause, resume, seek, setRate]
  );

  return <AudioPlayerContext.Provider value={value}>{children}</AudioPlayerContext.Provider>;
};

// eslint-disable-next-line react-refresh/only-export-components
export const useAudioPlayer = () => {
  const context = useContext(AudioPlayerContext);
  if (context === undefined) {
    throw new Error("useAudioPlayer must be used within an AudioProvider");
  }
  return context;
};
