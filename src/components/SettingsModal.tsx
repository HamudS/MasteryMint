import React, { useState } from "react";
import { FeatherSave, FeatherSettings, FeatherTrash, FeatherX } from "@subframe/core";
import { eraseAll } from "../lib/localDb";
import { useProfile } from "../hooks/useProfile";
import { Button } from "../ui/components/Button";
import { IconButton } from "../ui/components/IconButton";
import { IconWithBackground } from "../ui/components/IconWithBackground";
import { TextField } from "../ui/components/TextField";
import { DialogLayout } from "../ui/layouts/DialogLayout";

interface SettingsModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({ open, onOpenChange }) => {
  const { name, saveName } = useProfile();
  const [draft, setDraft] = useState(name);
  const [confirming, setConfirming] = useState(false);

  const handleSave = () => {
    saveName(draft);
    onOpenChange(false);
  };

  const handleErase = () => {
    eraseAll();
    window.location.reload();
  };

  return (
    <DialogLayout open={open} onOpenChange={onOpenChange}>
      <div className="flex w-full max-w-lg flex-col items-start gap-6 bg-default-background px-4 md:px-8 py-8">
        <div className="flex w-full items-center justify-between">
          <div className="flex items-center gap-4">
            <IconWithBackground size="large" icon={<FeatherSettings />} />
            <span className="text-heading-2 font-heading-2 text-default-font">Settings</span>
          </div>
          <IconButton variant="neutral-secondary" icon={<FeatherX />} onClick={() => onOpenChange(false)} aria-label="Close" />
        </div>

        <div className="flex w-full flex-col items-start gap-4">
          <TextField label="Your name" helpText="Used in the dashboard greeting" className="w-full">
            <TextField.Input value={draft} maxLength={40} onChange={(event: React.ChangeEvent<HTMLInputElement>) => setDraft(event.target.value)} />
          </TextField>
          <Button icon={<FeatherSave />} onClick={handleSave}>
            Save name
          </Button>
        </div>

        <div className="flex w-full flex-col items-start gap-4 border-t border-solid border-neutral-border pt-6">
          <span className="text-heading-3 font-heading-3 text-default-font">Your data</span>
          <span className="text-body font-body text-subtext-color">
            Modules, cards and results are saved only in this browser. They won’t appear on your other devices, and clearing your
            browser data removes them.
          </span>
          {confirming ? (
            <div className="flex w-full flex-wrap items-center gap-2">
              <Button variant="destructive-primary" icon={<FeatherTrash />} onClick={handleErase}>
                Erase everything
              </Button>
              <Button variant="neutral-secondary" onClick={() => setConfirming(false)}>
                Keep my data
              </Button>
            </div>
          ) : (
            <Button variant="destructive-secondary" icon={<FeatherTrash />} onClick={() => setConfirming(true)}>
              Erase my data
            </Button>
          )}
        </div>
      </div>
    </DialogLayout>
  );
};
