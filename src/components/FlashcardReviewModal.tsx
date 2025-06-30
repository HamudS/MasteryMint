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
import { Alert } from "../ui/components/Alert";
import { useFlashcards } from "../hooks/useFlashcards";
import { Flashcard } from "../types/database";
import { useStudyPageContent } from "../hooks/useStudyPageContent";

interface FlashcardReviewModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  deckName?: string;
  deckId?: string;
}

export const FlashcardReviewModal: React.FC<FlashcardReviewModalProps> = ({
  open,
  onOpenChange,
  deckName = "Photosynthesis Basics",
  deckId
}) => {
  const [currentCard, setCurrentCard] = useState(0);
  const [flashcards, setFlashcards] = useState<Flashcard[]>([]);
  const [isFlipped, setIsFlipped] = useState(false);
  const [isFlipping, setIsFlipping] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isStudyModule, setIsStudyModule] = useState(false);

  const { decks, getDueFlashcards, updateFlashcardReview } = useFlashcards();
  const { pageContent } = useStudyPageContent(isStudyModule && deckId ? deckId : undefined);

  // Load flashcards when modal opens
  useEffect(() => {
    if (open) {
      loadFlashcards();
    }
  }, [open, deckId, decks, pageContent]);

  const loadFlashcards = async () => {
    if (!open) return;
    
    try {
      setLoading(true);
      setError(null);
      
      // Check if this is a study module or a regular flashcard deck
      const isRegularDeck = decks.some(d => d.id === deckId);
      setIsStudyModule(!isRegularDeck);
      
      let cards: Flashcard[] = [];
      
      if (isRegularDeck && deckId) {
        // Get flashcards for regular deck
        cards = await getDueFlashcards(deckId);
      } else if (deckId) {
        // This might be a study module
        if (pageContent && pageContent.flashcards && pageContent.flashcards.length > 0) {
          // Convert study module flashcards to the Flashcard type
          cards = pageContent.flashcards.map((card, index) => ({
            id: `${deckId}-card-${index}`,
            deck_id: deckId,
            front: card.front,
            back: card.back,
            difficulty: 0,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString()
          })) as Flashcard[];
        } else {
          // Try to get flashcards using the service
          cards = await getDueFlashcards(deckId);
        }
      } else {
        // Find deck by name if deckId is not provided
        const deck = decks.find(d => d.name === deckName);
        if (deck) {
          cards = await getDueFlashcards(deck.id);
        } else {
          cards = await getDueFlashcards();
        }
      }
      
      setFlashcards(cards);
      setCurrentCard(0);
      setIsFlipped(false);
    } catch (err) {
      console.error('Error loading flashcards:', err);
      setError('Failed to load flashcards');
    } finally {
      setLoading(false);
    }
  };

  const handleFlipCard = () => {
    setIsFlipping(true);
    setTimeout(() => {
      setIsFlipped(!isFlipped);
      setIsFlipping(false);
    }, 150);
  };

  const handleCardResponse = async (response: 'forgot' | 'hard' | 'easy') => {
    if (flashcards.length === 0) return;
    
    try {
      // Map response to difficulty level (0-5)
      const difficultyMap = {
        'forgot': 0,
        'hard': 2,
        'easy': 4
      };
      
      const difficulty = difficultyMap[response];
      const currentFlashcard = flashcards[currentCard];
      
      // Update flashcard review data in database
      await updateFlashcardReview(currentFlashcard.id, difficulty);
      
      // Move to next card
      if (currentCard < flashcards.length - 1) {
        setCurrentCard(currentCard + 1);
        setIsFlipped(false);
      } else {
        // End of deck - close modal
        onOpenChange(false);
      }
    } catch (err) {
      console.error('Error updating flashcard review:', err);
      setError('Failed to update flashcard review');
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

  if (error) {
    return (
      <DialogLayout open={open} onOpenChange={onOpenChange}>
        <div className="flex h-full w-full flex-col items-center gap-6 bg-default-background px-8 py-8">
          <Alert
            variant="error"
            icon={<FeatherAlertCircle />}
            title="Error Loading Flashcards"
            description={error}
            actions={
              <Button variant="neutral-secondary" onClick={loadFlashcards}>
                Retry
              </Button>
            }
          />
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
              This deck doesn't have any flashcards yet or all cards have been reviewed.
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
      <div className={`flex h-full w-full flex-col items-center gap-6 bg-default-background px-8 py-8 ${
        isFullscreen ? 'fixed inset-0 z-50' : ''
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
        
        <div className="flex w-full max-w-[768px] items-center gap-4">
          <IconButton
            variant="neutral-secondary"
            icon={<FeatherChevronLeft />}
            onClick={handlePreviousCard}
            disabled={currentCard === 0}
          />
          
          <div 
            className={`flex grow shrink-0 basis-0 flex-col items-center gap-8 rounded-lg border border-solid border-neutral-border px-8 py-12 transition-all duration-300 ${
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
            <span className="text-heading-2 font-heading-2 text-default-font text-center">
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