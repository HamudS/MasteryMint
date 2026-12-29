import React, { useState, useEffect } from "react";
import { DialogLayout } from "../ui/layouts/DialogLayout";
import { Badge } from "../ui/components/Badge";
import { FeatherLayers } from "@subframe/core";
import { IconButton } from "../ui/components/IconButton";
import { FeatherMaximize2 } from "@subframe/core";
import { FeatherX } from "@subframe/core";
import { FeatherChevronLeft } from "@subframe/core";
import { IconWithBackground } from "../ui/components/IconWithBackground";
import { FeatherSun } from "@subframe/core";
import { Button } from "../ui/components/Button";
import { FeatherRefreshCw } from "@subframe/core";
import { FeatherChevronRight } from "@subframe/core";
import { FeatherAlertCircle } from "@subframe/core";
import { FeatherCheck } from "@subframe/core";
import { Loader } from "../ui/components/Loader";
import { flashcardsService, isDue } from "../services/flashcards";
import { Flashcard } from "../types/database";

interface FlashcardReviewModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  deckId: string;
}

export const FlashcardReviewModal: React.FC<FlashcardReviewModalProps> = ({
  open,
  onOpenChange,
  deckId
}) => {
  const [currentCard, setCurrentCard] = useState(0);
  const [flashcards, setFlashcards] = useState<Flashcard[]>([]);
  const [isFlipped, setIsFlipped] = useState(false);
  const [isFlipping, setIsFlipping] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [loading, setLoading] = useState(false);

  // Review the cards that are due, or the whole deck when nothing is due
  useEffect(() => {
    if (!open || !deckId) return;
    setLoading(true);
    (async () => {
      const cards = await flashcardsService.getCards(deckId);
      const due = cards.filter((card) => isDue(card));
      setFlashcards(due.length > 0 ? due : cards);
      setCurrentCard(0);
      setIsFlipped(false);
      setLoading(false);
    })();
  }, [open, deckId]);

  const handleFlipCard = () => {
    setIsFlipping(true);
    setTimeout(() => {
      setIsFlipped(!isFlipped);
      setIsFlipping(false);
    }, 150);
  };

  const handleCardResponse = async (response: 'forgot' | 'hard' | 'easy') => {
    const difficulty = { forgot: 0, hard: 2, easy: 4 }[response];
    await flashcardsService.reviewCard(flashcards[currentCard].id, difficulty);
    if (currentCard < flashcards.length - 1) {
      setCurrentCard(currentCard + 1);
      setIsFlipped(false);
    } else {
      onOpenChange(false);
    }
  };

  const handlePreviousCard = () => {
    if (currentCard > 0) {
      setCurrentCard(currentCard - 1);
      setIsFlipped(false);
    }
  };

  const handleNextCard = () => {
    if (currentCard < flashcards.length - 1) {
      setCurrentCard(currentCard + 1);
      setIsFlipped(false);
    }
  };

  const handleFullscreenToggle = () => {
    setIsFullscreen(!isFullscreen);
  };

  const handleClose = () => {
    onOpenChange(false);
    // Reset state when closing
    setCurrentCard(0);
    setIsFlipped(false);
    setIsFullscreen(false);
  };

  if (loading) {
    return (
      <DialogLayout open={open} onOpenChange={onOpenChange}>
        <div className="flex h-full w-full flex-col items-center justify-center gap-6 bg-default-background px-8 py-8">
          <div className="flex flex-col items-center gap-4">
            <Loader size="large" />
            <span className="text-body font-body text-subtext-color">
              Loading flashcards...
            </span>
          </div>
        </div>
      </DialogLayout>
    );
  }

  if (flashcards.length === 0) {
    return (
      <DialogLayout open={open} onOpenChange={onOpenChange}>
        <div className="flex h-full w-full flex-col items-center gap-6 bg-default-background px-8 py-8">
          <div className="flex flex-col items-center gap-4 text-center">
            <IconWithBackground size="large" icon={<FeatherLayers />} />
            <span className="text-heading-3 font-heading-3 text-default-font">
              No Flashcards Available
            </span>
            <span className="text-body font-body text-subtext-color">
              This deck doesn't have any flashcards yet.
            </span>
            <Button
              variant="neutral-secondary"
              onClick={handleClose}
            >
              Close
            </Button>
          </div>
        </div>
      </DialogLayout>
    );
  }

  return (
    <DialogLayout open={open} onOpenChange={onOpenChange}>
      <div className={`flex h-full w-full flex-col items-center gap-6 bg-default-background px-4 md:px-8 py-8 ${
        isFullscreen ? 'fixed inset-0 z-50 overflow-y-auto' : ''
      }`}>
        <div className="flex w-full max-w-[768px] items-center justify-between">
          <Badge variant="neutral" icon={<FeatherLayers />}>
            Card {currentCard + 1} of {flashcards.length}
          </Badge>
          <div className="flex items-center gap-2">
            <IconButton
              variant="neutral-secondary"
              icon={<FeatherMaximize2 />}
              onClick={handleFullscreenToggle}
            />
            <IconButton
              variant="neutral-secondary"
              icon={<FeatherX />}
              onClick={handleClose}
            />
          </div>
        </div>
        
        <div className="flex w-full max-w-[768px] items-center gap-1 md:gap-4">
          <IconButton
            variant="neutral-secondary"
            icon={<FeatherChevronLeft />}
            onClick={handlePreviousCard}
            disabled={currentCard === 0}
          />
          
          <div 
            className={`flex grow shrink-0 basis-0 flex-col items-center gap-8 rounded-lg border border-solid border-neutral-border px-4 md:px-8 py-8 md:py-12 transition-all duration-300 ${
              isFlipping ? 'scale-95' : 'scale-100'
            } ${
              isFlipped ? 'bg-brand-50 border-brand-200' : 'bg-neutral-50 border-neutral-border'
            }`}
            style={{
              transformStyle: 'preserve-3d',
              transform: isFlipping ? 'rotateY(90deg)' : 'rotateY(0deg)'
            }}
          >
            <IconWithBackground size="large" icon={<FeatherSun />} />
            <span className="text-heading-3 font-heading-3 md:text-heading-2 md:font-heading-2 text-default-font text-center">
              {isFlipped ? flashcards[currentCard].back : flashcards[currentCard].front}
            </span>
            <Button
              variant="neutral-secondary"
              icon={<FeatherRefreshCw />}
              onClick={handleFlipCard}
              disabled={isFlipping}
            >
              Flip Card
            </Button>
          </div>
          
          <IconButton
            variant="neutral-secondary"
            icon={<FeatherChevronRight />}
            onClick={handleNextCard}
            disabled={currentCard === flashcards.length - 1}
          />
        </div>
        
        {isFlipped && (
          <div className="flex w-full max-w-[768px] items-center justify-center gap-4">
            <Button
              variant="destructive-primary"
              icon={<FeatherX />}
              onClick={() => handleCardResponse('forgot')}
            >
              Forgot
            </Button>
            <Button
              icon={<FeatherAlertCircle />}
              onClick={() => handleCardResponse('hard')}
            >
              Hard
            </Button>
            <Button
              icon={<FeatherCheck />}
              onClick={() => handleCardResponse('easy')}
            >
              Easy
            </Button>
          </div>
        )}
      </div>
    </DialogLayout>
  );
};