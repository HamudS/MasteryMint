import React, { useState, useEffect } from "react";
import { Button } from "../ui/components/Button";
import { IconWithBackground } from "../ui/components/IconWithBackground";
import { TextField } from "../ui/components/TextField";
import { CheckboxCard } from "../ui/components/CheckboxCard";
import { Table } from "../ui/components/Table";
import { Progress } from "../ui/components/Progress";
import { Loader } from "../ui/components/Loader";
import { Alert } from "../ui/components/Alert";
import { AudioPlayerModal } from "../components/AudioPlayerModal";
import { CreatePlaylistModal } from "../components/CreatePlaylistModal";
import { BrowseTopicsModal } from "../components/BrowseTopicsModal";
import { SavedAudiosModal } from "../components/SavedAudiosModal";
import {
  FeatherPlus,
  FeatherHeadphones,
  FeatherPlay,
  FeatherBookOpen,
  FeatherList,
  FeatherBookmark,
  FeatherFolder,
  FeatherSearch,
  FeatherLeaf,
  FeatherActivity,
  FeatherZap,
  FeatherMusic,
  FeatherAlertCircle,
  FeatherBook,
} from "@subframe/core";
import { useAudioLessons } from "../hooks/useAudioLessons";
import { AudioLesson } from "../types/database";
import { useStudyModules } from "../hooks/useStudyModules";
import { studyPageContentService } from "../services/studyPageContent";
import { useAudioPlayer } from "../contexts/AudioContext";
import { generateAudioFromText } from "../services/audioGenerationService";

// Define the shape of the track object to be passed to the modal
interface TrackToPlay {
  id: string;
  src: string;
  title: string;
}

interface Playlist {
  id: string;
  name: string;
  description: string;
  lessonCount: number;
  totalDuration: string;
  createdAt: string;
}

interface SavedAudio {
  id: string;
  title: string;
  duration: string;
  icon: string;
  variant: "success" | "neutral" | "warning" | "brand";
}

interface StudyModuleAudio {
  id: string;
  title: string;
  content: string;
  duration: number;
  progress: number;
  last_played: string | null;
  user_id: string;
  created_at: string;
  updated_at: string;
}

export const AudioLessonsPage: React.FC = () => {
  const [searchValue, setSearchValue] = useState("");
  const [allTopicsFilter, setAllTopicsFilter] = useState(false);
  const [inProgressFilter, setInProgressFilter] = useState(false);
  const [completedFilter, setCompletedFilter] = useState(false);
  const [isAudioPlayerOpen, setIsAudioPlayerOpen] = useState(false);
  const [isCreatePlaylistOpen, setIsCreatePlaylistOpen] = useState(false);
  const [isBrowseTopicsOpen, setIsBrowseTopicsOpen] = useState(false);
  const [isSavedAudiosOpen, setIsSavedAudiosOpen] = useState(false);
  const [selectedTrack, setSelectedTrack] = useState<TrackToPlay | null>(null);
  const [playlists, setPlaylists] = useState<Playlist[]>([]);
  const [savedAudios, setSavedAudios] = useState<SavedAudio[]>([]);
  const [studyModuleAudios, setStudyModuleAudios] = useState<
    StudyModuleAudio[]
  >([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const {
    audioLessons,
    loading: lessonsLoading,
    error: lessonsError,
    refetch,
    createAudioLesson,
    updateProgress,
  } = useAudioLessons();
  const { studyModules, loading: modulesLoading } = useStudyModules();
  const audioPlayer = useAudioPlayer();

  useEffect(() => {
    const loadStudyModuleAudios = async () => {
      try {
        setIsLoading(true);
        const moduleAudios: StudyModuleAudio[] = [];
        for (const module of studyModules) {
          try {
            const pageContent =
              await studyPageContentService.getStudyPageContent(module.id);
            if (
              pageContent &&
              pageContent.audio &&
              pageContent.audio.transcript
            ) {
              const audio: StudyModuleAudio = {
                id: module.id,
                user_id: module.user_id,
                title: `${module.title} Audio`,
                content: pageContent.audio.transcript,
                duration: pageContent.audio.duration || 600,
                progress: module.progress,
                last_played: null,
                created_at: module.created_at,
                updated_at: module.updated_at,
              };
              moduleAudios.push(audio);
            }
          } catch (err) {
            console.error(`Error loading audio for module ${module.id}:`, err);
          }
        }
        setStudyModuleAudios(moduleAudios);
        setError(null);
      } catch (err) {
        console.error("Error loading study module audios:", err);
        setError("Failed to load audio from study modules");
      } finally {
        setIsLoading(false);
      }
    };
    if (!modulesLoading) {
      loadStudyModuleAudios();
    }
  }, [studyModules, modulesLoading]);

  const getIcon = (iconName: string) => {
    switch (iconName) {
      case "leaf":
        return <FeatherLeaf />;
      case "activity":
        return <FeatherActivity />;
      case "zap":
        return <FeatherZap />;
      default:
        return <FeatherLeaf />;
    }
  };

  const handlePlayLesson = async (lesson: AudioLesson | StudyModuleAudio) => {
    if (audioPlayer.currentTrack?.id === lesson.id) {
      setIsAudioPlayerOpen(true);
      return;
    }
    setIsLoading(true);
    setError(null);
    try {
      // const textToSpeak = (lesson as any).content || (lesson as any).transcript;
      const textToSpeak = "Hello, Welcome.";
      if (!textToSpeak)
        throw new Error("This lesson has no text content to play.");

      const audioUrl = await generateAudioFromText(textToSpeak);
      setSelectedTrack({
        id: lesson.id,
        src: audioUrl,
        title: lesson.title,
      });
      setIsAudioPlayerOpen(true);

      if ("progress" in lesson && "last_played" in lesson) {
        await updateProgress(lesson.id, lesson.progress);
      }
    } catch (err: any) {
      console.error("Failed to prepare audio:", err);
      setError(err.message || "An unknown error occurred.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleCreatePlaylist = () => {
    setIsCreatePlaylistOpen(true);
  };

  const handlePlaylistCreated = (playlistData: {
    name: string;
    description: string;
    selectedLessons: string[];
  }) => {
    const allLessons = [...audioLessons, ...studyModuleAudios];
    const selectedLessonData = allLessons.filter((lesson) =>
      playlistData.selectedLessons.includes(lesson.id)
    );
    const totalMinutes = selectedLessonData.reduce(
      (total, lesson) => total + lesson.duration / 60,
      0
    );
    const hours = Math.floor(totalMinutes / 60);
    const minutes = Math.floor(totalMinutes % 60);
    const totalDuration = hours > 0 ? `${hours}h ${minutes}m` : `${minutes}m`;
    const newPlaylist: Playlist = {
      id: Date.now().toString(),
      name: playlistData.name,
      description: playlistData.description,
      lessonCount: playlistData.selectedLessons.length,
      totalDuration,
      createdAt: "Just now",
    };
    setPlaylists((prev) => [newPlaylist, ...prev]);
  };

  const handleBrowseTopics = () => {
    setIsBrowseTopicsOpen(true);
  };

  const handleTopicSelected = async (topic: string) => {
    try {
      const newLesson = await createAudioLesson({
        title: `${topic} Audio Lesson`,
        content: `Audio content for ${topic}`,
        duration: 600,
        progress: 0,
        last_played: null,
      });
      handlePlayLesson(newLesson);
    } catch (err) {
      console.error("Error creating audio lesson:", err);
      const existingLesson = audioLessons.find((lesson) =>
        lesson.title.toLowerCase().includes(topic.toLowerCase())
      );
      if (existingLesson) {
        handlePlayLesson(existingLesson);
      }
    }
  };

  const handleViewSaved = () => {
    setIsSavedAudiosOpen(true);
  };

  const handleBookmarkAudio = (lessonTitle: string) => {
    const allLessons = [...audioLessons, ...studyModuleAudios];
    const lesson = allLessons.find((l) => l.title === lessonTitle);
    if (lesson && !savedAudios.find((saved) => saved.title === lessonTitle)) {
      const newSavedAudio: SavedAudio = {
        id: lesson.id,
        title: lesson.title,
        duration: formatDuration(lesson.duration),
        icon: "leaf",
        variant: "success",
      };
      setSavedAudios((prev) => [...prev, newSavedAudio]);
    }
  };

  const handlePlayPlaylist = (playlistId: string) => {
    const playlist = playlists.find((p) => p.id === playlistId);
    const allLessons = [...audioLessons, ...studyModuleAudios];
    if (playlist && allLessons.length > 0) {
      const firstLessonInPlaylist = allLessons.find(
        (l) => l.id === playlist.id
      );
      if (firstLessonInPlaylist) handlePlayLesson(firstLessonInPlaylist);
    }
  };

  const formatDuration = (seconds: number): string => {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${minutes}:${remainingSeconds.toString().padStart(2, "0")}`;
  };

  const allAudioLessons = [...audioLessons, ...studyModuleAudios];
  const filteredLessons = allAudioLessons.filter((lesson) => {
    const matchesSearch = lesson.title
      .toLowerCase()
      .includes(searchValue.toLowerCase());
    if (!matchesSearch) return false;
    if (inProgressFilter && lesson.progress === 0) return false;
    if (completedFilter && lesson.progress !== 100) return false;
    return true;
  });

  const loading = lessonsLoading || isLoading;
  const combinedError = lessonsError || error;

  if (loading) {
    return (
      <div className="flex h-full w-full items-center justify-center bg-default-background">
        <div className="flex flex-col items-center gap-4">
          <Loader size="large" />
          <span className="text-body font-body text-subtext-color">
            Loading your audio lessons...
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
          title="Error Loading Audio Lessons"
          description={combinedError as string}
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
    <div className="container max-w-none flex h-full w-full flex-col items-start gap-6 md:gap-8 bg-default-background py-6 md:py-12 px-4 md:px-8 pb-24">
      <div className="flex w-full items-start justify-between flex-col lg:flex-row gap-4">
        <div className="flex grow shrink-0 basis-0 flex-col items-start gap-2 text-center lg:text-left">
          <span className="text-heading-2 md:text-heading-1 font-heading-2 md:font-heading-1 text-default-font">
            Audio Lessons
          </span>
          <span className="text-body font-body text-subtext-color">
            Listen and learn at your own pace
          </span>
        </div>
        <Button
          icon={<FeatherPlus />}
          onClick={handleCreatePlaylist}
          className="w-full lg:w-auto"
        >
          Create Playlist
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 w-full">
        <div className="flex flex-col items-center gap-4 rounded-md border border-solid border-neutral-border bg-default-background px-4 md:px-6 py-4 md:py-6">
          <IconWithBackground size="large" icon={<FeatherHeadphones />} />
          <div className="flex w-full flex-col items-center gap-1 text-center">
            <span className="text-heading-3 font-heading-3 text-default-font">
              Continue Learning
            </span>
            <span className="text-body font-body text-subtext-color">
              Resume where you left off
            </span>
          </div>
          <Button
            icon={<FeatherPlay />}
            onClick={() => {
              const inProgressLesson = allAudioLessons.find(
                (l) => l.progress > 0 && l.progress < 100
              );
              if (inProgressLesson) {
                handlePlayLesson(inProgressLesson);
              } else if (allAudioLessons.length > 0) {
                handlePlayLesson(allAudioLessons[0]);
              }
            }}
            className="w-full"
            disabled={allAudioLessons.length === 0}
          >
            Continue Listening
          </Button>
        </div>
        <div className="flex flex-col items-center gap-4 rounded-md border border-solid border-neutral-border bg-default-background px-4 md:px-6 py-4 md:py-6">
          <IconWithBackground
            variant="success"
            size="large"
            icon={<FeatherBookOpen />}
          />
          <div className="flex w-full flex-col items-center gap-1 text-center">
            <span className="text-heading-3 font-heading-3 text-default-font">
              By Topic
            </span>
            <span className="text-body font-body text-subtext-color">
              Browse lessons by subject
            </span>
          </div>
          <Button
            icon={<FeatherList />}
            onClick={handleBrowseTopics}
            className="w-full"
          >
            Browse Topics
          </Button>
        </div>
        <div className="flex flex-col items-center gap-4 rounded-md border border-solid border-neutral-border bg-default-background px-4 md:px-6 py-4 md:py-6">
          <IconWithBackground
            variant="warning"
            size="large"
            icon={<FeatherBookmark />}
          />
          <div className="flex w-full flex-col items-center gap-1 text-center">
            <span className="text-heading-3 font-heading-3 text-default-font">
              Saved
            </span>
            <span className="text-body font-body text-subtext-color">
              Your bookmarked lessons
            </span>
          </div>
          <Button
            icon={<FeatherFolder />}
            onClick={handleViewSaved}
            className="w-full"
          >
            View Saved
          </Button>
        </div>
      </div>

      <div className="flex w-full flex-col items-start gap-4">
        <div className="flex w-full items-center justify-between">
          <span className="text-heading-2 font-heading-2 text-default-font">
            Created Playlists
          </span>
        </div>

        {playlists.length === 0 ? (
          <div className="flex w-full flex-col items-center gap-4 py-8 rounded-md border border-solid border-neutral-border bg-neutral-50">
            <IconWithBackground
              size="large"
              variant="neutral"
              icon={<FeatherMusic />}
            />
            <div className="flex flex-col items-center gap-2 text-center">
              <span className="text-heading-3 font-heading-3 text-default-font">
                No Playlists Yet
              </span>
              <span className="text-body font-body text-subtext-color">
                Create your first playlist to organize your audio lessons
              </span>
            </div>
            <Button icon={<FeatherPlus />} onClick={handleCreatePlaylist}>
              Create Playlist
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 w-full">
            {playlists.map((playlist) => (
              <div
                key={playlist.id}
                className="flex flex-col items-start gap-4 rounded-md border border-solid border-neutral-border bg-default-background px-4 md:px-6 py-4 md:py-6"
              >
                <div className="flex w-full items-start justify-between">
                  <IconWithBackground
                    size="large"
                    variant="brand"
                    icon={<FeatherMusic />}
                  />
                  <span className="text-caption font-caption text-subtext-color">
                    {playlist.createdAt}
                  </span>
                </div>
                <div className="flex w-full flex-col items-start gap-2">
                  <span className="text-heading-3 font-heading-3 text-default-font">
                    {playlist.name}
                  </span>
                  <span className="text-body font-body text-subtext-color">
                    {playlist.description}
                  </span>
                  <div className="flex items-center gap-4 text-caption font-caption text-subtext-color">
                    <span>{playlist.lessonCount} lessons</span>
                    <span>{playlist.totalDuration}</span>
                  </div>
                </div>
                <Button
                  icon={<FeatherPlay />}
                  onClick={() => handlePlayPlaylist(playlist.id)}
                  className="w-full"
                  size="small"
                >
                  Play Playlist
                </Button>
              </div>
            ))}
          </div>
        )}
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
              placeholder="Search audio lessons..."
              value={searchValue}
              onChange={(event: React.ChangeEvent<HTMLInputElement>) => {
                setSearchValue(event.target.value);
              }}
            />
          </TextField>
          <div className="flex items-center gap-2 flex-wrap">
            <CheckboxCard
              hideCheckbox={true}
              checked={allTopicsFilter}
              onCheckedChange={setAllTopicsFilter}
            >
              <span className="text-body-bold font-body-bold text-default-font">
                All Topics
              </span>
            </CheckboxCard>
            <CheckboxCard
              hideCheckbox={true}
              checked={inProgressFilter}
              onCheckedChange={setInProgressFilter}
            >
              <span className="text-body-bold font-body-bold text-default-font">
                In Progress
              </span>
            </CheckboxCard>
            <CheckboxCard
              hideCheckbox={true}
              checked={completedFilter}
              onCheckedChange={setCompletedFilter}
            >
              <span className="text-body-bold font-body-bold text-default-font">
                Completed
              </span>
            </CheckboxCard>
          </div>
        </div>

        {filteredLessons.length === 0 ? (
          <div className="flex w-full flex-col items-center gap-4 py-12 rounded-md border border-solid border-neutral-border bg-neutral-50">
            <IconWithBackground
              size="large"
              variant="neutral"
              icon={<FeatherHeadphones />}
            />
            <div className="flex flex-col items-center gap-2 text-center">
              <span className="text-heading-3 font-heading-3 text-default-font">
                {allAudioLessons.length === 0
                  ? "No Audio Lessons Yet"
                  : "No Lessons Match Your Search"}
              </span>
              <span className="text-body font-body text-subtext-color">
                {allAudioLessons.length === 0
                  ? "Create your first audio lesson by Browse topics"
                  : "Try adjusting your search or filter criteria"}
              </span>
            </div>
            {allAudioLessons.length === 0 && (
              <Button icon={<FeatherList />} onClick={handleBrowseTopics}>
                Browse Topics
              </Button>
            )}
          </div>
        ) : (
          <div className="w-full overflow-x-auto">
            <Table
              header={
                <Table.HeaderRow>
                  <Table.HeaderCell>LESSON TITLE</Table.HeaderCell>
                  <Table.HeaderCell>DURATION</Table.HeaderCell>
                  <Table.HeaderCell>PROGRESS</Table.HeaderCell>
                  <Table.HeaderCell>LAST PLAYED</Table.HeaderCell>
                  <Table.HeaderCell />
                </Table.HeaderRow>
              }
            >
              {filteredLessons.map((lesson) => (
                <Table.Row key={lesson.id}>
                  <Table.Cell>
                    <div className="flex items-center gap-4">
                      <IconWithBackground
                        variant="success"
                        icon={
                          studyModuleAudios.some((a) => a.id === lesson.id) ? (
                            <FeatherBook />
                          ) : (
                            getIcon("leaf")
                          )
                        }
                      />
                      <span className="text-body-bold font-body-bold text-default-font">
                        {lesson.title}
                      </span>
                    </div>
                  </Table.Cell>
                  <Table.Cell>
                    <span className="text-body font-body text-subtext-color">
                      {formatDuration(lesson.duration)}
                    </span>
                  </Table.Cell>
                  <Table.Cell>
                    <div className="flex w-48 flex-none flex-col items-start gap-2">
                      <Progress value={lesson.progress} />
                      <span className="text-caption font-caption text-subtext-color">
                        {lesson.progress === 100
                          ? "Completed"
                          : lesson.progress === 0
                          ? "Not Started"
                          : `${lesson.progress}% Complete`}
                      </span>
                    </div>
                  </Table.Cell>
                  <Table.Cell>
                    <span className="text-body font-body text-subtext-color">
                      {lesson.last_played
                        ? new Date(lesson.last_played).toLocaleDateString()
                        : "Never"}
                    </span>
                  </Table.Cell>
                  <Table.Cell>
                    <Button
                      icon={<FeatherPlay />}
                      onClick={() => handlePlayLesson(lesson)}
                      size="small"
                    >
                      {lesson.progress === 0
                        ? "Start"
                        : lesson.progress === 100
                        ? "Play"
                        : "Resume"}
                    </Button>
                  </Table.Cell>
                </Table.Row>
              ))}
            </Table>
          </div>
        )}
      </div>

      <AudioPlayerModal
        open={isAudioPlayerOpen}
        onOpenChange={setIsAudioPlayerOpen}
        trackToPlay={selectedTrack}
        onBookmark={handleBookmarkAudio}
      />

      <CreatePlaylistModal
        open={isCreatePlaylistOpen}
        onOpenChange={setIsCreatePlaylistOpen}
        onPlaylistCreated={handlePlaylistCreated}
        audioLessons={allAudioLessons as AudioLesson[]}
      />

      <BrowseTopicsModal
        open={isBrowseTopicsOpen}
        onOpenChange={setIsBrowseTopicsOpen}
        onStartListening={handleTopicSelected}
      />

      <SavedAudiosModal
        open={isSavedAudiosOpen}
        onOpenChange={setIsSavedAudiosOpen}
        savedAudios={savedAudios}
        onPlayAudio={(title) => {
          const lesson = allAudioLessons.find((l) => l.title === title);
          if (lesson) {
            handlePlayLesson(lesson);
          }
        }}
      />
    </div>
  );
};
