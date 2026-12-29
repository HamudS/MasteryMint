import React, { useState } from "react";
import { Button } from "../ui/components/Button";
import { IconWithBackground } from "../ui/components/IconWithBackground";
import { TextField } from "../ui/components/TextField";
import { CheckboxCard } from "../ui/components/CheckboxCard";
import { Table } from "../ui/components/Table";
import { FlashcardDeckRow } from "../components/FlashcardDeckRow";
import { FlashcardReviewModal } from "../components/FlashcardReviewModal";
import { CreateDeckModal } from "../components/CreateDeckModal";
import { Loader } from "../ui/components/Loader";
import {
  FeatherPlus,
  FeatherClock,
  FeatherZap,
  FeatherSearch,
  FeatherLayers,
} from "@subframe/core";
import { useFlashcards } from "../hooks/useFlashcards";

export const FlashcardsPage: React.FC = () => {
  const [searchValue, setSearchValue] = useState("");
  const [dueTodayFilter, setDueTodayFilter] = useState(false);
  const [notSeenFilter, setNotSeenFilter] = useState(false);
  const [masteredFilter, setMasteredFilter] = useState(false);
  const [isReviewModalOpen, setIsReviewModalOpen] = useState(false);
  const [isCreateDeckOpen, setIsCreateDeckOpen] = useState(false);
  const [selectedDeckId, setSelectedDeckId] = useState("");
  const { decks, loading, refetch, createDeck } = useFlashcards();

  const handleReview = (deckId: string) => {
    setSelectedDeckId(deckId);
    setIsReviewModalOpen(true);
  };

  const handleReviewOpenChange = (open: boolean) => {
    setIsReviewModalOpen(open);
    if (!open) refetch();
  };

  const handleCreateDeck = () => {
    setIsCreateDeckOpen(true);
  };

  const filteredDecks = decks.filter(
    (deck) =>
      deck.name.toLowerCase().includes(searchValue.toLowerCase()) &&
      (!dueTodayFilter || deck.due > 0) &&
      (!notSeenFilter || !deck.lastReviewed) &&
      (!masteredFilter || deck.mastery === 100)
  );
  const cardsDue = decks.reduce((sum, deck) => sum + deck.due, 0);
  const cardsTotal = decks.reduce((sum, deck) => sum + deck.total, 0);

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
            <IconWithBackground size="large" icon={<FeatherLayers />} />
            <span className="text-heading-2 md:text-heading-1 font-heading-2 md:font-heading-1 text-default-font">
              {decks.length}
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
              {cardsTotal}
            </span>
          </div>
          <span className="text-body font-body text-subtext-color text-center">
            Total Cards
          </span>
        </div>
        <div className="flex flex-col items-center justify-center gap-2 rounded-md border border-solid border-neutral-border px-6 md:px-12 py-6 md:py-8">
          <div className="flex items-center gap-2">
            <IconWithBackground
              variant="warning"
              size="large"
              icon={<FeatherClock />}
            />
            <span className="text-heading-2 md:text-heading-1 font-heading-2 md:font-heading-1 text-default-font">
              {cardsDue}
            </span>
          </div>
          <span className="text-body font-body text-subtext-color text-center">
            Cards Due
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
                {decks.length === 0
                  ? "No Flashcard Decks Yet"
                  : "No Decks Match Your Search"}
              </span>
              <span className="text-body font-body text-subtext-color">
                {decks.length === 0
                  ? "Create your first flashcard deck to start studying"
                  : "Try adjusting your search or filter criteria"}
              </span>
            </div>
            {decks.length === 0 && (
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
                  <Table.HeaderCell>DUE</Table.HeaderCell>
                  <Table.HeaderCell>LAST REVIEWED</Table.HeaderCell>
                  <Table.HeaderCell />
                </Table.HeaderRow>
              }
            >
              {filteredDecks.map((deck) => (
                <FlashcardDeckRow
                  key={deck.id}
                  deck={deck}
                  onReview={() => handleReview(deck.id)}
                />
              ))}
            </Table>
          </div>
        )}
      </div>

      {/* Flashcard Review Modal */}
      <FlashcardReviewModal
        open={isReviewModalOpen}
        onOpenChange={handleReviewOpenChange}
        deckId={selectedDeckId}
      />

      {/* Create Deck Modal */}
      <CreateDeckModal
        open={isCreateDeckOpen}
        onOpenChange={setIsCreateDeckOpen}
        onDeckCreated={(deck) => createDeck({ name: deck.name, description: deck.description }, deck.cards)}
      />
    </div>
  );
};
