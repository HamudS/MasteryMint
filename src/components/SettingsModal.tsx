import React, { useState } from "react";
import { DialogLayout } from "../ui/layouts/DialogLayout";
import { IconButton } from "../ui/components/IconButton";
import { FeatherX } from "@subframe/core";
import { IconWithBackground } from "../ui/components/IconWithBackground";
import { FeatherSettings } from "@subframe/core";
import { Tabs } from "../ui/components/Tabs";
import { FeatherUser } from "@subframe/core";
import { FeatherBell } from "@subframe/core";
import { FeatherShield } from "@subframe/core";
import { FeatherPalette } from "@subframe/core";
import { TextField } from "../ui/components/TextField";
import { Switch } from "../ui/components/Switch";
import { Button } from "../ui/components/Button";
import { FeatherSave } from "@subframe/core";
import { Select } from "../ui/components/Select";
import { RadioGroup } from "../ui/components/RadioGroup";
import { Badge } from "../ui/components/Badge";

interface SettingsModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  open,
  onOpenChange
}) => {
  const [activeTab, setActiveTab] = useState("profile");
  
  // Profile settings
  const [displayName, setDisplayName] = useState("Irvin");
  const [email, setEmail] = useState("irvin@example.com");
  const [timezone, setTimezone] = useState("UTC-8");
  
  // Notification settings
  const [pushNotifications, setPushNotifications] = useState(true);
  const [emailNotifications, setEmailNotifications] = useState(true);
  const [studyReminders, setStudyReminders] = useState(true);
  const [weeklyProgress, setWeeklyProgress] = useState(false);
  
  // Privacy settings
  const [profileVisibility, setProfileVisibility] = useState("private");
  const [dataSharing, setDataSharing] = useState(false);
  const [analyticsTracking, setAnalyticsTracking] = useState(true);
  
  // Appearance settings
  const [theme, setTheme] = useState("light");
  const [language, setLanguage] = useState("en");
  const [fontSize, setFontSize] = useState("medium");

  const handleSave = () => {
    console.log('Saving settings...');
    onOpenChange(false);
  };

  const handleClose = () => {
    onOpenChange(false);
  };

  const renderProfileTab = () => (
    <div className="flex w-full flex-col items-start gap-6">
      <div className="flex w-full flex-col items-start gap-4">
        <span className="text-heading-3 font-heading-3 text-default-font">
          Personal Information
        </span>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 w-full">
          <TextField
            label="Display Name"
            className="w-full"
          >
            <TextField.Input
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
            />
          </TextField>
          <TextField
            label="Email Address"
            className="w-full"
          >
            <TextField.Input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </TextField>
        </div>
        <Select
          label="Timezone"
          value={timezone}
          onValueChange={setTimezone}
          className="w-full md:w-64"
        >
          <Select.Item value="UTC-8">Pacific Time (UTC-8)</Select.Item>
          <Select.Item value="UTC-5">Eastern Time (UTC-5)</Select.Item>
          <Select.Item value="UTC+0">Greenwich Mean Time (UTC+0)</Select.Item>
          <Select.Item value="UTC+1">Central European Time (UTC+1)</Select.Item>
        </Select>
      </div>
      
      <div className="flex w-full flex-col items-start gap-4">
        <span className="text-heading-3 font-heading-3 text-default-font">
          Learning Preferences
        </span>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 w-full">
          <Select
            label="Default Study Duration"
            value="30"
            onValueChange={() => {}}
            className="w-full"
          >
            <Select.Item value="15">15 minutes</Select.Item>
            <Select.Item value="30">30 minutes</Select.Item>
            <Select.Item value="45">45 minutes</Select.Item>
            <Select.Item value="60">1 hour</Select.Item>
          </Select>
          <Select
            label="Review Frequency"
            value="daily"
            onValueChange={() => {}}
            className="w-full"
          >
            <Select.Item value="daily">Daily</Select.Item>
            <Select.Item value="every-other-day">Every Other Day</Select.Item>
            <Select.Item value="weekly">Weekly</Select.Item>
          </Select>
        </div>
      </div>
    </div>
  );

  const renderNotificationsTab = () => (
    <div className="flex w-full flex-col items-start gap-6">
      <div className="flex w-full flex-col items-start gap-4">
        <span className="text-heading-3 font-heading-3 text-default-font">
          Push Notifications
        </span>
        <div className="flex w-full flex-col items-start gap-4">
          <div className="flex w-full items-center justify-between">
            <div className="flex flex-col items-start">
              <span className="text-body-bold font-body-bold text-default-font">
                Enable Push Notifications
              </span>
              <span className="text-caption font-caption text-subtext-color">
                Receive notifications on your device
              </span>
            </div>
            <Switch
              checked={pushNotifications}
              onCheckedChange={setPushNotifications}
            />
          </div>
          <div className="flex w-full items-center justify-between">
            <div className="flex flex-col items-start">
              <span className="text-body-bold font-body-bold text-default-font">
                Study Reminders
              </span>
              <span className="text-caption font-caption text-subtext-color">
                Get reminded when it's time to study
              </span>
            </div>
            <Switch
              checked={studyReminders}
              onCheckedChange={setStudyReminders}
            />
          </div>
        </div>
      </div>
      
      <div className="flex w-full flex-col items-start gap-4">
        <span className="text-heading-3 font-heading-3 text-default-font">
          Email Notifications
        </span>
        <div className="flex w-full flex-col items-start gap-4">
          <div className="flex w-full items-center justify-between">
            <div className="flex flex-col items-start">
              <span className="text-body-bold font-body-bold text-default-font">
                Email Notifications
              </span>
              <span className="text-caption font-caption text-subtext-color">
                Receive updates via email
              </span>
            </div>
            <Switch
              checked={emailNotifications}
              onCheckedChange={setEmailNotifications}
            />
          </div>
          <div className="flex w-full items-center justify-between">
            <div className="flex flex-col items-start">
              <span className="text-body-bold font-body-bold text-default-font">
                Weekly Progress Report
              </span>
              <span className="text-caption font-caption text-subtext-color">
                Get a summary of your weekly progress
              </span>
            </div>
            <Switch
              checked={weeklyProgress}
              onCheckedChange={setWeeklyProgress}
            />
          </div>
        </div>
      </div>
    </div>
  );

  const renderPrivacyTab = () => (
    <div className="flex w-full flex-col items-start gap-6">
      <div className="flex w-full flex-col items-start gap-4">
        <span className="text-heading-3 font-heading-3 text-default-font">
          Profile Privacy
        </span>
        <RadioGroup
          label="Profile Visibility"
          value={profileVisibility}
          onValueChange={setProfileVisibility}
        >
          <RadioGroup.Option value="public" label="Public - Anyone can see your profile" />
          <RadioGroup.Option value="friends" label="Friends Only - Only your friends can see your profile" />
          <RadioGroup.Option value="private" label="Private - Only you can see your profile" />
        </RadioGroup>
      </div>
      
      <div className="flex w-full flex-col items-start gap-4">
        <span className="text-heading-3 font-heading-3 text-default-font">
          Data & Analytics
        </span>
        <div className="flex w-full flex-col items-start gap-4">
          <div className="flex w-full items-center justify-between">
            <div className="flex flex-col items-start">
              <span className="text-body-bold font-body-bold text-default-font">
                Share Anonymous Usage Data
              </span>
              <span className="text-caption font-caption text-subtext-color">
                Help improve the platform by sharing anonymous usage statistics
              </span>
            </div>
            <Switch
              checked={dataSharing}
              onCheckedChange={setDataSharing}
            />
          </div>
          <div className="flex w-full items-center justify-between">
            <div className="flex flex-col items-start">
              <span className="text-body-bold font-body-bold text-default-font">
                Analytics Tracking
              </span>
              <span className="text-caption font-caption text-subtext-color">
                Allow tracking for personalized learning recommendations
              </span>
            </div>
            <Switch
              checked={analyticsTracking}
              onCheckedChange={setAnalyticsTracking}
            />
          </div>
        </div>
      </div>
    </div>
  );

  const renderAppearanceTab = () => (
    <div className="flex w-full flex-col items-start gap-6">
      <div className="flex w-full flex-col items-start gap-4">
        <span className="text-heading-3 font-heading-3 text-default-font">
          Theme & Display
        </span>
        <RadioGroup
          label="Theme"
          value={theme}
          onValueChange={setTheme}
        >
          <RadioGroup.Option value="light" label="Light Theme" />
          <RadioGroup.Option value="dark" label="Dark Theme" />
          <RadioGroup.Option value="auto" label="Auto (System Preference)" />
        </RadioGroup>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 w-full">
          <Select
            label="Language"
            value={language}
            onValueChange={setLanguage}
            className="w-full"
          >
            <Select.Item value="en">English</Select.Item>
            <Select.Item value="es">Español</Select.Item>
            <Select.Item value="fr">Français</Select.Item>
            <Select.Item value="de">Deutsch</Select.Item>
          </Select>
          <Select
            label="Font Size"
            value={fontSize}
            onValueChange={setFontSize}
            className="w-full"
          >
            <Select.Item value="small">Small</Select.Item>
            <Select.Item value="medium">Medium</Select.Item>
            <Select.Item value="large">Large</Select.Item>
          </Select>
        </div>
      </div>
      
      <div className="flex w-full flex-col items-start gap-4">
        <span className="text-heading-3 font-heading-3 text-default-font">
          Accessibility
        </span>
        <div className="flex w-full flex-col items-start gap-4">
          <div className="flex w-full items-center justify-between">
            <div className="flex flex-col items-start">
              <span className="text-body-bold font-body-bold text-default-font">
                High Contrast Mode
              </span>
              <span className="text-caption font-caption text-subtext-color">
                Increase contrast for better visibility
              </span>
            </div>
            <Switch
              checked={false}
              onCheckedChange={() => {}}
            />
          </div>
          <div className="flex w-full items-center justify-between">
            <div className="flex flex-col items-start">
              <span className="text-body-bold font-body-bold text-default-font">
                Reduce Motion
              </span>
              <span className="text-caption font-caption text-subtext-color">
                Minimize animations and transitions
              </span>
            </div>
            <Switch
              checked={false}
              onCheckedChange={() => {}}
            />
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <DialogLayout open={open} onOpenChange={onOpenChange}>
      <div className="flex h-full w-full max-w-4xl flex-col items-start gap-6 bg-default-background px-8 py-8">
        <div className="flex w-full items-center justify-between">
          <div className="flex items-center gap-4">
            <IconWithBackground size="large" icon={<FeatherSettings />} />
            <span className="text-heading-2 font-heading-2 text-default-font">
              Settings
            </span>
          </div>
          <IconButton
            variant="neutral-secondary"
            icon={<FeatherX />}
            onClick={handleClose}
          />
        </div>
        
        <div className="flex w-full flex-col items-start gap-6">
          <Tabs className="w-full">
            <Tabs.Item 
              active={activeTab === "profile"} 
              icon={<FeatherUser />}
              onClick={() => setActiveTab("profile")}
            >
              Profile
            </Tabs.Item>
            <Tabs.Item 
              active={activeTab === "notifications"} 
              icon={<FeatherBell />}
              onClick={() => setActiveTab("notifications")}
            >
              Notifications
            </Tabs.Item>
            <Tabs.Item 
              active={activeTab === "privacy"} 
              icon={<FeatherShield />}
              onClick={() => setActiveTab("privacy")}
            >
              Privacy
            </Tabs.Item>
            <Tabs.Item 
              active={activeTab === "appearance"} 
              icon={<FeatherPalette />}
              onClick={() => setActiveTab("appearance")}
            >
              Appearance
            </Tabs.Item>
          </Tabs>
          
          <div className="flex w-full flex-col items-start gap-6 min-h-96">
            {activeTab === "profile" && renderProfileTab()}
            {activeTab === "notifications" && renderNotificationsTab()}
            {activeTab === "privacy" && renderPrivacyTab()}
            {activeTab === "appearance" && renderAppearanceTab()}
          </div>
          
          {/* Actions */}
          <div className="flex w-full items-center justify-between border-t border-solid border-neutral-border pt-6">
            <Badge variant="neutral">
              Changes are saved automatically
            </Badge>
            <div className="flex items-center gap-2">
              <Button
                variant="neutral-secondary"
                onClick={handleClose}
              >
                Close
              </Button>
              <Button
                icon={<FeatherSave />}
                onClick={handleSave}
              >
                Save Changes
              </Button>
            </div>
          </div>
        </div>
      </div>
    </DialogLayout>
  );
};

export default { SettingsModal };