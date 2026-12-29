import React, { useRef, useState } from 'react';
import { Download, Monitor, Moon, Sun, Trash2, Upload } from 'lucide-react';
import { Button, Field, inputClass, Modal, PageTitle, Segmented } from '../components/ui';
import { useProfile } from '../hooks/useProfile';
import { eraseAll, exportData, importData } from '../lib/localDb';
import { Theme, useTheme } from '../lib/theme';

const Section: React.FC<{ title: string; text?: string; children: React.ReactNode }> = ({ title, text, children }) => (
  <section className="grid gap-4 border-t border-line py-8 md:grid-cols-[16rem_1fr] md:gap-10">
    <div className="flex flex-col gap-1">
      <h2 className="text-h3 font-semibold">{title}</h2>
      {text && <p className="text-small text-ink-2">{text}</p>}
    </div>
    <div className="flex flex-col items-start gap-4">{children}</div>
  </section>
);

export default function Settings() {
  const { name, saveName } = useProfile();
  const { theme, setTheme } = useTheme();
  const [draft, setDraft] = useState(name);
  const [saved, setSaved] = useState(false);
  const [message, setMessage] = useState('');
  const [erasing, setErasing] = useState(false);
  const picker = useRef<HTMLInputElement>(null);

  const backup = () => {
    const url = URL.createObjectURL(new Blob([JSON.stringify(exportData(), null, 2)], { type: 'application/json' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = `masterymint-backup-${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const restore = async (file?: File) => {
    if (!file) return;
    try {
      importData(JSON.parse(await file.text()));
      setMessage('Backup restored. Your study sets and progress are back.');
    } catch (error) {
      setMessage(error instanceof Error && error.message.includes('MasteryMint') ? error.message : 'This file couldn’t be read. Choose a backup downloaded from MasteryMint.');
    }
  };

  return (
    <div className="max-w-4xl">
      <PageTitle title="Settings" />

      <Section title="Your name" text="Used in the greeting on Today.">
        <form
          className="flex w-full max-w-md flex-col gap-3 sm:flex-row sm:items-end"
          onSubmit={(event) => {
            event.preventDefault();
            saveName(draft);
            setSaved(true);
          }}
        >
          <div className="flex-1">
            <Field label="Name">
              <input
                className={inputClass}
                value={draft}
                maxLength={40}
                onChange={(event) => {
                  setDraft(event.target.value);
                  setSaved(false);
                }}
              />
            </Field>
          </div>
          <Button type="submit" variant="secondary">
            {saved ? 'Saved' : 'Save name'}
          </Button>
        </form>
      </Section>

      <Section title="Appearance">
        <Segmented<Theme>
          label="Theme"
          value={theme}
          onChange={setTheme}
          options={[
            { value: 'system', label: 'Match device', icon: <Monitor className="size-4" aria-hidden /> },
            { value: 'light', label: 'Light', icon: <Sun className="size-4" aria-hidden /> },
            { value: 'dark', label: 'Dark', icon: <Moon className="size-4" aria-hidden /> },
          ]}
        />
      </Section>

      <Section title="Your data" text="Everything is saved in this browser only. It isn’t sent anywhere, and it won’t appear on your other devices.">
        <p className="max-w-read">Download a backup to keep your study sets safe, or to move them to another browser.</p>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" icon={<Download className="size-4" aria-hidden />} onClick={backup}>
            Download a backup
          </Button>
          <Button variant="secondary" icon={<Upload className="size-4" aria-hidden />} onClick={() => picker.current?.click()}>
            Restore a backup
          </Button>
          <input
            ref={picker}
            type="file"
            accept="application/json,.json"
            className="hidden"
            onChange={(event) => {
              restore(event.target.files?.[0]);
              event.target.value = '';
            }}
          />
        </div>
        {message && (
          <p role="status" className="border-l-[3px] border-mint-ink pl-4">
            {message}
          </p>
        )}
        <Button variant="danger" icon={<Trash2 className="size-4" aria-hidden />} onClick={() => setErasing(true)}>
          Erase everything
        </Button>
      </Section>

      <Section title="About">
        <p className="max-w-read text-ink-2">
          MasteryMint builds study sets from the text you give it, so every fact comes from the source. Topics come from Wikipedia under the CC BY-SA licence. Made by{' '}
          <a className="font-bold text-ink underline decoration-ink/30 underline-offset-4" href="https://hamuds.github.io/">
            Mohammed Seid Adem
          </a>
          .{' '}
          <a className="font-bold text-ink underline decoration-ink/30 underline-offset-4" href="https://github.com/HamudS/MasteryMint">
            Source code
          </a>
        </p>
      </Section>

      <Modal open={erasing} onClose={() => setErasing(false)} title="Erase everything?">
        <p className="text-ink-2">All study sets, cards, quiz results and your streak will be deleted from this browser. Download a backup first if you might want them back.</p>
        <div className="mt-6 flex flex-wrap justify-end gap-2">
          <Button variant="secondary" onClick={() => setErasing(false)}>
            Keep my data
          </Button>
          <Button
            variant="danger"
            onClick={() => {
              eraseAll();
              window.location.hash = '';
              window.location.reload();
            }}
          >
            Erase everything
          </Button>
        </div>
      </Modal>
    </div>
  );
}
