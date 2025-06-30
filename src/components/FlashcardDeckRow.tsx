import React from "react";
import { IconWithBackground } from "../ui/components/IconWithBackground";
import { Progress } from "../ui/components/Progress";
import { Badge } from "../ui/components/Badge";
import { Button } from "../ui/components/Button";
import { Table } from "../ui/components/Table";
import { FeatherLeaf, FeatherActivity, FeatherZap, FeatherBook, FeatherLayers } from "@subframe/core";
import { FlashcardDeck } from "../types";

interface FlashcardDeckRowProps {
  deck: FlashcardDeck;
  onContinueReview?: (deckName: string, deckId: string) => void;
}

const getIcon = (iconName: string) => {
  switch (iconName) {
    case 'leaf': return <FeatherLeaf />;
    case 'activity': return <FeatherActivity />;
    case 'zap': return <FeatherZap />;
    case 'book': return <FeatherBook />;
    default: return <FeatherLayers />;
  }
};

const getBadgeVariant = (dueCards: number): 'neutral' | 'warning' | 'error' => {
  if (dueCards >= 10) return 'error';
  if (dueCards >= 5) return 'warning';
  return 'neutral';
};

export const FlashcardDeckRow: React.FC<FlashcardDeckRowProps> = ({
  deck,
  onContinueReview
}) => {
  return (
    <Table.Row>
      <Table.Cell>
        <div className="flex items-center gap-4">
          <IconWithBackground 
            variant={deck.variant}
            icon={getIcon(deck.icon)} 
          />
          <span className="text-body-bold font-body-bold text-default-font">
            {deck.name}
          </span>
        </div>
      </Table.Cell>
      <Table.Cell>
        <div className="flex w-48 flex-none flex-col items-start gap-2">
          <Progress value={deck.progress} />
          <span className="text-caption font-caption text-subtext-color">
            {deck.progress}% Mastered
          </span>
        </div>
      </Table.Cell>
      <Table.Cell>
        <Badge variant={getBadgeVariant(deck.dueCards)}>
          {deck.dueCards} Cards
        </Badge>
      </Table.Cell>
      <Table.Cell>
        <span className="text-body font-body text-subtext-color">
          {deck.lastReviewed}
        </span>
      </Table.Cell>
      <Table.Cell>
        <Button 
          onClick={() => onContinueReview && onContinueReview(deck.name, deck.id)}
        >
          Review Cards
        </Button>
      </Table.Cell>
    </Table.Row>
  );
};