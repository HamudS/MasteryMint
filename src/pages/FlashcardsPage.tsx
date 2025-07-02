import React, { useState, useEffect } from "react";
import { Button } from "../ui/components/Button";
import { IconWithBackground } from "../ui/components/IconWithBackground";
import { TextField } from "../ui/components/TextField";
import { CheckboxCard } from "../ui/components/CheckboxCard";
import { Table } from "../ui/components/Table";
import { FlashcardDeckRow } from "../components/FlashcardDeckRow";
import { FlashcardReviewModal } from "../components/FlashcardReviewModal";
import { CreateDeckModal } from "../components/CreateDeckModal";
import { Loader } from "../ui/components/Loader";
import { Alert } from "../ui/components/Alert";
import {
  FeatherPlus,
  FeatherClock,
  FeatherZap,
  FeatherSearch,
  FeatherAlertCircle,
  FeatherLayers,
  FeatherBook,
} from "@subframe/core";
import { useFlashcards } from "../hooks/useFlashcards";
import { FlashcardDeck } from "../types";
import { useStudyModules } from "../hooks/useStudyModules";
import { studyPageContentService } from "../services/studyPageContent";

export const FlashcardsPage: React.FC = () => {
  const [searchValue, setSearchValue] = useState("");
  const [dueTodayFilter, setDueTodayFilter] = useState(false);
  const [notSeenFilter, setNotSeenFilter] = useState(false);
  const [masteredFilter, setMasteredFilter] = useState(false);
  const [isReviewModalOpen, setIsReviewModalOpen] = useState(false);
  const [isCreateDeckOpen, setIsCreateDeckOpen] = useState(false);
  const [selectedDeck, setSelectedDeck] = useState<string>("");
  const [selectedDeckId, setSelectedDeckId] = useState<string>("");
  const [studyModuleFlashcards, setStudyModuleFlashcards] = useState<
    FlashcardDeck[]
  >([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Fetch data from hooks
  const {
    decks,
    loading: decksLoading,
    error: decksError,
    refetch,
    createDeck,
    getDueFlashcards,
  } = useFlashcards();
  const { studyModules, loading: modulesLoading } = useStudyModules();

  // Load flashcards from study modules
  useEffect(() => {
    const loadStudyModuleFlashcards = async () => {
      try {
        setIsLoading(true);

        // Create an array to hold all the flashcard decks from study modules
        const moduleFlashcards: FlashcardDeck[] = [];

        // For each study module, check if it has flashcards
        for (const module of studyModules) {
          try {
            // Fetch the study page content for this module using the service directly
            const pageContent =
              await studyPageContentService.getStudyPageContent(module.id);

            // If the module has flashcards, create a deck for it
            if (
              pageContent &&
              pageContent.flashcards &&
              pageContent.flashcards.length > 0
            ) {
              const deck: FlashcardDeck = {
                id: module.id,
                name: module.title,
                progress: module.progress,
                dueCards: pageContent.flashcards.length,
                lastReviewed: new Date(module.updated_at).toLocaleDateString(),
                icon: "book",
                variant:
                  module.status === "completed"
                    ? "success"
                    : module.status === "in-progress"
                    ? "warning"
                    : "neutral",
              };

              moduleFlashcards.push(deck);
            }
          } catch (err) {
            console.error(
              `Error loading flashcards for module ${module.id}:`,
              err
            );
            // Continue with other modules even if one fails
          }
        }

        setStudyModuleFlashcards(moduleFlashcards);
        setError(null);
      } catch (err) {
        console.error("Error loading study module flashcards:", err);
        setError("Failed to load flashcards from study modules");
      } finally {
        setIsLoading(false);
      }
    };

    if (!modulesLoading) {
      loadStudyModuleFlashcards();
    }
  }, [studyModules, modulesLoading]);

  const handleContinueReview = (
    deckName: string,
    deckId: string,
    isStudyModule: boolean = false
  ) => {
    setSelectedDeck(deckName);
    setSelectedDeckId(deckId);
    setIsReviewModalOpen(true);
  };

  const handleCreateDeck = () => {
    setIsCreateDeckOpen(true);
  };

  const handleDeckCreated = async (newDeck: {
    name: string;
    description: string;
    cards: Array<{ front: string; back: string }>;
  }) => {
    try {
      await createDeck(
        {
          name: newDeck.name,
          description: newDeck.description,
        },
        newDeck.cards
      );
    } catch (err) {
      console.error("Error creating deck:", err);
    }
  };

  // Combine regular decks and study module flashcards
  const allDecks = [
    ...decks.map((deck) => ({
      id: deck.id,
      name: deck.name,
      progress: 0, // TODO: Calculate from flashcards
      dueCards: 0, // TODO: Calculate from due flashcards
      lastReviewed: "Never", // TODO: Calculate from flashcard reviews
      icon: "layers",
      variant: "neutral" as const,
    })),
    ...studyModuleFlashcards,
  ];

  // Filter decks based on search
  const filteredDecks = allDecks.filter((deck) => {
    return deck.name.toLowerCase().includes(searchValue.toLowerCase());
  });

  const loading = decksLoading || isLoading;
  const combinedError = decksError || error;

  if (loading) {
    return (
      <div className="flex h-full w-full items-center justify-center bg-default-background">
        <div className="flex flex-col items-center gap-4">
          <Loader size="large" />
          <span className="text-body font-body text-subtext-color">
            Loading your flashcards...
          </span>
        </div>
      </div>
    );
  }

  if (combinedError) {
    return (
      <div className="container max-w-none flex w-full grow shrink-0 basis-0 flex-col items-start gap-6 md:gap-8 bg-default-background py-6 md:py-12 px-4 md:px-8">
        <Alert
          variant="error"
          icon={<FeatherAlertCircle />}
          title="Error Loading Flashcards"
          description={combinedError}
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
      <div className="flex w-full items-start justify-between flex-col lg:flex-row gap-4">
        <div className="flex grow shrink-0 basis-0 flex-col items-start gap-2 text-center lg:text-left">
          <span className="text-heading-2 md:text-heading-1 font-heading-2 md:font-heading-1 text-default-font">
            Flashcards
          </span>
          <span className="text-body font-body text-subtext-color">
            Review and manage your study decks
          </span>
        </div>
        <Button
          icon={<FeatherPlus />}
          onClick={handleCreateDeck}
          className="w-full lg:w-auto"
        >
          Create Custom Deck
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 w-full">
        <div className="flex flex-col items-center justify-center gap-2 rounded-md border border-solid border-neutral-border px-6 md:px-12 py-6 md:py-8">
          <div className="flex items-center gap-2">
            <IconWithBackground size="large" icon={<FeatherClock />} />
            <span className="text-heading-2 md:text-heading-1 font-heading-2 md:font-heading-1 text-default-font">
              {filteredDecks.length}
            </span>
          </div>
          <span className="text-body font-body text-subtext-color text-center">
            Total Decks
          </span>
        </div>
        <div className="flex flex-col items-center justify-center gap-2 rounded-md border border-solid border-neutral-border px-6 md:px-12 py-6 md:py-8">
          <div className="flex items-center gap-2">
            <IconWithBackground variant="success" size="large" />
            <span className="text-heading-2 md:text-heading-1 font-heading-2 md:font-heading-1 text-default-font">
              {studyModuleFlashcards.length}
            </span>
          </div>
          <span className="text-body font-body text-subtext-color text-center">
            Study Module Decks
          </span>
        </div>
        <div className="flex flex-col items-center justify-center gap-2 rounded-md border border-solid border-neutral-border px-6 md:px-12 py-6 md:py-8">
          <div className="flex items-center gap-2">
            <IconWithBackground
              variant="warning"
              size="large"
              icon={<FeatherZap />}
            />
            <span className="text-heading-2 md:text-heading-1 font-heading-2 md:font-heading-1 text-default-font">
              {decks.length}
            </span>
          </div>
          <span className="text-body font-body text-subtext-color text-center">
            Custom Decks
          </span>
        </div>
      </div>

      <div className="flex w-full flex-col items-start gap-4">
        <div className="flex w-full flex-wrap items-center gap-4 flex-col lg:flex-row">
          <TextField
            className="h-auto grow shrink-0 basis-0 w-full lg:w-auto"
            variant="filled"
            label=""
            helpText=""
            icon={<FeatherSearch />}
          >
            <TextField.Input
              placeholder="Search flashcards..."
              value={searchValue}
              onChange={(event: React.ChangeEvent<HTMLInputElement>) => {
                setSearchValue(event.target.value);
              }}
            />
          </TextField>
          <div className="flex items-center gap-2 flex-wrap">
            <CheckboxCard
              hideCheckbox={true}
              checked={dueTodayFilter}
              onCheckedChange={setDueTodayFilter}
            >
              <span className="text-body-bold font-body-bold text-default-font">
                Due Today
              </span>
            </CheckboxCard>
            <CheckboxCard
              hideCheckbox={true}
              checked={notSeenFilter}
              onCheckedChange={setNotSeenFilter}
            >
              <span className="text-body-bold font-body-bold text-default-font">
                Not Seen
              </span>
            </CheckboxCard>
            <CheckboxCard
              hideCheckbox={true}
              checked={masteredFilter}
              onCheckedChange={setMasteredFilter}
            >
              <span className="text-body-bold font-body-bold text-default-font">
                Mastered
              </span>
            </CheckboxCard>
          </div>
        </div>

        {filteredDecks.length === 0 ? (
          <div className="flex w-full flex-col items-center gap-4 py-12 rounded-md border border-solid border-neutral-border bg-neutral-50">
            <IconWithBackground
              size="large"
              variant="neutral"
              icon={<FeatherZap />}
            />
            <div className="flex flex-col items-center gap-2 text-center">
              <span className="text-heading-3 font-heading-3 text-default-font">
                {allDecks.length === 0
                  ? "No Flashcard Decks Yet"
                  : "No Decks Match Your Search"}
              </span>
              <span className="text-body font-body text-subtext-color">
                {allDecks.length === 0
                  ? "Create your first flashcard deck to start studying"
                  : "Try adjusting your search or filter criteria"}
              </span>
            </div>
            {allDecks.length === 0 && (
              <Button icon={<FeatherPlus />} onClick={handleCreateDeck}>
                Create Deck
              </Button>
            )}
          </div>
        ) : (
          <div className="w-full overflow-x-auto">
            <Table
              header={
                <Table.HeaderRow>
                  <Table.HeaderCell>DECK NAME</Table.HeaderCell>
                  <Table.HeaderCell>PROGRESS</Table.HeaderCell>
                  <Table.HeaderCell>CARDS</Table.HeaderCell>
                  <Table.HeaderCell>LAST REVIEWED</Table.HeaderCell>
                  <Table.HeaderCell />
                </Table.HeaderRow>
              }
            >
              {filteredDecks.map((deck) => (
                <FlashcardDeckRow
                  key={deck.id}
                  deck={deck}
                  onContinueReview={() =>
                    handleContinueReview(deck.name, deck.id)
                  }
                />
              ))}
            </Table>
          </div>
        )}
      </div>

      {/* Flashcard Review Modal */}
      <FlashcardReviewModal
        open={isReviewModalOpen}
        onOpenChange={setIsReviewModalOpen}
        deckName={selectedDeck}
        deckId={selectedDeckId}
      />

      {/* Create Deck Modal */}
      <CreateDeckModal
        open={isCreateDeckOpen}
        onOpenChange={setIsCreateDeckOpen}
        onDeckCreated={handleDeckCreated}
      />
    </div>
  );
};
