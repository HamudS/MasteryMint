"use client";

import React, { useState } from "react";
import { DialogLayout } from "../ui/layouts/DialogLayout";
import { IconButton } from "../ui/components/IconButton";
import { FeatherX } from "@subframe/core";
import { TextField } from "../ui/components/TextField";
import { TextArea } from "../ui/components/TextArea";
import { Button } from "../ui/components/Button";
import { FeatherPlus } from "@subframe/core";
import { FeatherSave } from "@subframe/core";
import { IconWithBackground } from "../ui/components/IconWithBackground";
import { FeatherLayers } from "@subframe/core";
import { Badge } from "../ui/components/Badge";

interface CreateDeckModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onDeckCreated?: (deck: {
    name: string;
    description: string;
    cards: Array<{ front: string; back: string }>;
  }) => void;
}

interface FlashcardPair {
  id: string;
  front: string;
  back: string;
}

export const CreateDeckModal: React.FC<CreateDeckModalProps> = ({
  open,
  onOpenChange,
  onDeckCreated
}) => {
  const [deckName, setDeckName] = useState("");
  const [description, setDescription] = useState("");
  const [cards, setCards] = useState<FlashcardPair[]>([
    { id: "1", front: "", back: "" },
    { id: "2", front: "", back: "" }
  ]);

  const handleAddCard = () => {
    const newCard: FlashcardPair = {
      id: Date.now().toString(),
      front: "",
      back: ""
    };
    setCards([...cards, newCard]);
  };

  const handleRemoveCard = (id: string) => {
    if (cards.length > 2) {
      setCards(cards.filter(card => card.id !== id));
    }
  };

  const handleCardChange = (id: string, field: 'front' | 'back', value: string) => {
    setCards(cards.map(card => 
      card.id === id ? { ...card, [field]: value } : card
    ));
  };

  const handleSave = () => {
    const validCards = cards.filter(card => card.front.trim() && card.back.trim());
    if (deckName.trim() && validCards.length >= 2) {
      const deckData = {
        name: deckName.trim(),
        description: description.trim(),
        cards: validCards.map(card => ({
          front: card.front.trim(),
          back: card.back.trim()
        }))
      };
      
      if (onDeckCreated) {
        onDeckCreated(deckData);
      }
      
      onOpenChange(false);
      // Reset form
      setDeckName("");
      setDescription("");
      setCards([
        { id: "1", front: "", back: "" },
        { id: "2", front: "", back: "" }
      ]);
    }
  };

  const handleClose = () => {
    onOpenChange(false);
  };

  const validCards = cards.filter(card => card.front.trim() && card.back.trim());

  return (
    <DialogLayout open={open} onOpenChange={onOpenChange}>
      <div className="flex h-full w-full max-w-4xl flex-col items-start gap-6 bg-default-background px-8 py-8">
        <div className="flex w-full items-center justify-between">
          <div className="flex items-center gap-4">
            <IconWithBackground size="large" icon={<FeatherLayers />} />
            <span className="text-heading-2 font-heading-2 text-default-font">
              Create Custom Deck
            </span>
          </div>
          <IconButton
            variant="neutral-secondary"
            icon={<FeatherX />}
            onClick={handleClose}
          />
        </div>
        
        <div className="flex w-full flex-col items-start gap-6">
          {/* Deck Information */}
          <div className="flex w-full flex-col items-start gap-4 rounded-lg border border-solid border-neutral-border bg-neutral-50 px-6 py-6">
            <span className="text-heading-3 font-heading-3 text-default-font">
              Deck Information
            </span>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 w-full">
              <TextField
                label="Deck Name"
                className="w-full"
              >
                <TextField.Input
                  placeholder="Enter deck name..."
                  value={deckName}
                  onChange={(e) => setDeckName(e.target.value)}
                />
              </TextField>
              <div className="flex items-center gap-2">
                <span className="text-body-bold font-body-bold text-default-font">
                  Cards:
                </span>
                <Badge variant="neutral">
                  {validCards.length} valid
                </Badge>
              </div>
            </div>
            <TextArea
              label="Description (Optional)"
              className="w-full"
            >
              <TextArea.Input
                placeholder="Describe what this deck covers..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </TextArea>
          </div>
          
          {/* Flashcards */}
          <div className="flex w-full flex-col items-start gap-4">
            <div className="flex w-full items-center justify-between">
              <span className="text-heading-3 font-heading-3 text-default-font">
                Flashcards
              </span>
              <Button
                variant="neutral-secondary"
                icon={<FeatherPlus />}
                onClick={handleAddCard}
              >
                Add Card
              </Button>
            </div>
            
            <div className="flex w-full flex-col items-start gap-4 max-h-96 overflow-y-auto">
              {cards.map((card, index) => (
                <div key={card.id} className="flex w-full flex-col items-start gap-4 rounded-lg border border-solid border-neutral-border bg-default-background px-6 py-6">
                  <div className="flex w-full items-center justify-between">
                    <span className="text-body-bold font-body-bold text-default-font">
                      Card {index + 1}
                    </span>
                    {cards.length > 2 && (
                      <IconButton
                        variant="destructive-secondary"
                        size="small"
                        icon={<FeatherX />}
                        onClick={() => handleRemoveCard(card.id)}
                      />
                    )}
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 w-full">
                    <TextArea
                      label="Front (Question)"
                      className="w-full"
                    >
                      <TextArea.Input
                        placeholder="Enter the question or prompt..."
                        value={card.front}
                        onChange={(e) => handleCardChange(card.id, 'front', e.target.value)}
                      />
                    </TextArea>
                    <TextArea
                      label="Back (Answer)"
                      className="w-full"
                    >
                      <TextArea.Input
                        placeholder="Enter the answer or explanation..."
                        value={card.back}
                        onChange={(e) => handleCardChange(card.id, 'back', e.target.value)}
                      />
                    </TextArea>
                  </div>
                </div>
              ))}
            </div>
          </div>
          
          {/* Actions */}
          <div className="flex w-full items-center justify-between border-t border-solid border-neutral-border pt-6">
            <span className="text-caption font-caption text-subtext-color">
              Minimum 2 cards required. {validCards.length < 2 ? `Need ${2 - validCards.length} more valid cards.` : 'Ready to create!'}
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
                disabled={!deckName.trim() || validCards.length < 2}
              >
                Create Deck
              </Button>
            </div>
          </div>
        </div>
      </div>
    </DialogLayout>
  );
};