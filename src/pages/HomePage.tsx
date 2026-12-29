import React, { useEffect, useRef, useState } from "react";
import {
  FeatherAlertCircle,
  FeatherArrowUp,
  FeatherFileText,
  FeatherPaperclip,
  FeatherX,
} from "@subframe/core";
import { DefaultPageLayout } from "../ui/layouts/DefaultPageLayout";
import { Alert } from "../ui/components/Alert";
import { IconButton } from "../ui/components/IconButton";
import { Loader } from "../ui/components/Loader";
import { createModule, MaterialError } from "../services/material";
import { fileKind } from "../services/material/source";
import { NavigationProps } from "../types";

const EXAMPLES = ["Black holes", "French Revolution", "Machine learning", "Human heart"];

export const HomePage: React.FC<NavigationProps> = ({ currentPage, onNavigate }) => {
  const [inputValue, setInputValue] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [working, setWorking] = useState("");
  const [error, setError] = useState("");
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Auto-resize textarea based on content
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
      textareaRef.current.style.height = `${textareaRef.current.scrollHeight}px`;
    }
  }, [inputValue]);

  const canSubmit = !working && (file !== null || inputValue.trim().length > 0);

  const generate = async (input: string, source: File | null) => {
    setError("");
    setWorking(source ? `Reading ${source.name}` : "Making your study module");
    try {
      const module = await createModule(input.trim(), source);
      sessionStorage.setItem("studyModuleId", module.id);
      onNavigate?.("study");
    } catch (err) {
      if (!(err instanceof MaterialError)) console.error(err);
      setError(err instanceof MaterialError ? err.message : "Something went wrong while making the module. Please try again.");
      setWorking("");
    }
  };

  const handleSubmit = () => {
    if (canSubmit) generate(inputValue, file);
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      handleSubmit();
    }
  };

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const chosen = event.target.files?.[0] ?? null;
    event.target.value = ""; // so the same file can be chosen again
    if (!chosen) return;
    if (!fileKind(chosen.name)) {
      setError("That file type isn’t supported. Use a PDF, Word (.docx) or text file.");
      return;
    }
    setError("");
    setFile(chosen);
  };

  const handleNewQuery = () => {
    setInputValue("");
    setFile(null);
    setError("");
    textareaRef.current?.focus();
  };

  return (
    <DefaultPageLayout currentPage={currentPage} onNavigate={onNavigate} onNewQuery={handleNewQuery}>
      <div className="relative container max-w-none flex min-h-full w-full flex-col items-center justify-center bg-brand-50 py-12 px-4 md:px-8 lg:px-12">
        <a
          href="https://bolt.new/"
          target="_blank"
          rel="noopener noreferrer"
          className="absolute top-3 right-3 md:top-4 z-10"
        >
          <img
            src={`${import.meta.env.BASE_URL}black_circle_360x360.png`}
            alt="Made with Bolt"
            className="h-auto w-12 md:w-20 flex-none transition-transform hover:scale-105"
          />
        </a>

        <div className="flex w-full max-w-[640px] flex-col items-center justify-center gap-8">
          <div className="flex flex-col items-center gap-4 text-center">
            <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
              <img
                className="h-12 w-12 md:h-16 md:w-16 flex-none object-cover"
                src={`${import.meta.env.BASE_URL}brain.png`}
                alt=""
                loading="eager"
              />
              <h1 className="text-heading-2 font-heading-2 md:text-heading-1 md:font-heading-1 text-default-font">
                Learn it once. Remember it.
              </h1>
            </div>
            <span className="text-body font-body text-subtext-color">
              Turn any topic or document into a summary, a mind map, flashcards and a quiz. No account needed.
            </span>
          </div>

          <div className="flex w-full flex-col items-center gap-3">
            <div className="flex w-full flex-none flex-col gap-2 rounded-md border border-solid border-brand-primary bg-default-background px-2 py-2 shadow-sm">
              {file && (
                <div className="flex max-w-full items-center gap-2 self-start rounded-md bg-brand-50 px-2 py-1">
                  <FeatherFileText className="flex-none text-body font-body text-brand-700" />
                  <span className="truncate text-caption-bold font-caption-bold text-brand-700">{file.name}</span>
                  <IconButton
                    size="small"
                    variant="neutral-tertiary"
                    icon={<FeatherX />}
                    onClick={() => setFile(null)}
                    disabled={working !== ""}
                    aria-label="Remove file"
                  />
                </div>
              )}
              <div className="flex w-full items-end gap-2">
                <IconButton
                  variant="brand-secondary"
                  size="large"
                  icon={<FeatherPaperclip />}
                  onClick={() => fileInputRef.current?.click()}
                  disabled={working !== ""}
                  aria-label="Upload a PDF, Word or text file"
                />
                <textarea
                  ref={textareaRef}
                  className="grow basis-0 min-w-0 border-none bg-transparent text-body font-body text-default-font outline-none placeholder:text-neutral-500 resize-none max-h-[160px] overflow-y-auto py-2.5"
                  placeholder={file ? "Ready. Press the arrow to start." : "Type a topic or paste your notes"}
                  aria-label="Topic or notes"
                  value={inputValue}
                  onChange={(event) => setInputValue(event.target.value)}
                  onKeyDown={handleKeyDown}
                  disabled={working !== "" || file !== null}
                  rows={1}
                />
                <IconButton
                  variant={canSubmit ? "brand-primary" : "brand-secondary"}
                  size="large"
                  icon={<FeatherArrowUp />}
                  onClick={handleSubmit}
                  disabled={!canSubmit}
                  aria-label="Make study module"
                />
              </div>
            </div>

            {working ? (
              <div className="flex items-center gap-3 py-2" role="status">
                <Loader size="medium" />
                <span className="text-body font-body text-default-font">{working}…</span>
              </div>
            ) : (
              <div className="flex flex-wrap items-center justify-center gap-2">
                {EXAMPLES.map((topic) => (
                  <button
                    key={topic}
                    type="button"
                    className="rounded-full border border-solid border-brand-200 bg-default-background px-4 py-2 text-body font-body text-brand-700 hover:bg-brand-100"
                    onClick={() => {
                      setInputValue(topic);
                      setFile(null);
                      generate(topic, null);
                    }}
                  >
                    {topic}
                  </button>
                ))}
              </div>
            )}

            {error && (
              <Alert className="w-full" variant="error" icon={<FeatherAlertCircle />} title="That didn’t work" description={error} />
            )}

            <span className="text-center text-caption font-caption text-subtext-color">
              Topics are looked up on Wikipedia. Files and notes are read in your browser and never uploaded.
            </span>
          </div>
        </div>
      </div>

      <input
        ref={fileInputRef}
        type="file"
        accept=".pdf,.docx,.txt,.md"
        onChange={handleFileChange}
        style={{ display: "none" }}
      />
    </DefaultPageLayout>
  );
};
