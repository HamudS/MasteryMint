import React from "react";
import { IconWithBackground } from "../ui/components/IconWithBackground";
import { Progress } from "../ui/components/Progress";
import { Badge } from "../ui/components/Badge";
import { Button } from "../ui/components/Button";
import { Table } from "../ui/components/Table";
import { FeatherBook, FeatherLayers } from "@subframe/core";
import { DeckSummary } from "../hooks/useFlashcards";

interface FlashcardDeckRowProps {
  deck: DeckSummary;
  onReview: () => void;
}

const getBadgeVariant = (dueCards: number): 'neutral' | 'warning' | 'error' => {
  if (dueCards >= 10) return 'error';
  if (dueCards >= 5) return 'warning';
  return 'neutral';
};

export const FlashcardDeckRow: React.FC<FlashcardDeckRowProps> = ({
  deck,
  onReview
}) => {
  return (
    <Table.Row>
      <Table.Cell>
        <div className="flex items-center gap-4">
          <IconWithBackground 
            variant={deck.mastery === 100 ? "success" : "neutral"}
            icon={deck.fromModule ? <FeatherBook /> : <FeatherLayers />}
          />
          <span className="text-body-bold font-body-bold text-default-font">
            {deck.name}
          </span>
        </div>
      </Table.Cell>
      <Table.Cell>
        <div className="flex w-48 flex-none flex-col items-start gap-2">
          <Progress value={deck.mastery} />
          <span className="text-caption font-caption text-subtext-color">
            {deck.mastery}% Mastered
          </span>
        </div>
      </Table.Cell>
      <Table.Cell>
        <Badge variant={getBadgeVariant(deck.due)}>
          {deck.due} of {deck.total} due
        </Badge>
      </Table.Cell>
      <Table.Cell>
        <span className="text-body font-body text-subtext-color">
          {deck.lastReviewed ? new Date(deck.lastReviewed).toLocaleDateString() : "Never"}
        </span>
      </Table.Cell>
      <Table.Cell>
        <Button 
          onClick={onReview}
        >
          Review Cards
        </Button>
      </Table.Cell>
    </Table.Row>
  );
};