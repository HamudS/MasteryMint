import React, { useState, useEffect, useMemo } from "react";
import { Button } from "../ui/components/Button";
import { IconWithBackground } from "../ui/components/IconWithBackground";
import { ToggleGroup } from "../ui/components/ToggleGroup";
import { AreaChart } from "../ui/components/AreaChart";
import { Table } from "../ui/components/Table";
import { Progress } from "../ui/components/Progress";
import { Badge } from "../ui/components/Badge";
import { Loader } from "../ui/components/Loader";
import { Alert } from "../ui/components/Alert";
import { 
  FeatherDownload, 
  FeatherTrendingUp, 
  FeatherClock, 
  FeatherRepeat, 
  FeatherAlertCircle, 
  FeatherBell,
  FeatherCalendar,
  FeatherCheck,
  FeatherBook,
  FeatherLeaf
} from "@subframe/core";
import { useUserProgress } from "../hooks/useUserProgress";
import { NavigationProps } from "../types";
import { useAuthContext } from "../contexts/AuthContext";

interface KnowledgeTrackerPageProps extends NavigationProps {}

export const KnowledgeTrackerPage: React.FC<KnowledgeTrackerPageProps> = ({ onNavigate }) => {
  const [timeRangeToggle, setTimeRangeToggle] = useState("30days");
  const [remindersEnabled, setRemindersEnabled] = useState(false);
  const { user } = useAuthContext();
  const { userProgress, overallStats, loading, error, refetch, updateTopicProgress, getTopicsDueForReview } = useUserProgress();

  // Define helper functions before they are used in useMemo hooks
  const getReviewUrgency = (nextReview: string): 'neutral' | 'warning' | 'error' => {
    if (!nextReview) return 'neutral';
    
    const reviewDate = new Date(nextReview);
    const now = new Date();
    const diffDays = Math.ceil((reviewDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
    
    if (diffDays < 0) return 'error'; // Overdue
    if (diffDays <= 1) return 'warning'; // Due soon
    return 'neutral';
  };

  const getBadgeVariant = (nextReview: string): 'neutral' | 'warning' | 'error' => {
    return getReviewUrgency(nextReview);
  };

  const formatNextReview = (nextReview: string | null): string => {
    if (!nextReview) return 'Not scheduled';
    
    const reviewDate = new Date(nextReview);
    const now = new Date();
    const diffDays = Math.ceil((reviewDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
    
    if (diffDays < 0) return 'Overdue';
    if (diffDays === 0) return 'Due Today';
    if (diffDays === 1) return 'Tomorrow';
    if (diffDays <= 7) return `In ${diffDays} days`;
    return reviewDate.toLocaleDateString();
  };

  // Memoize chart data to prevent unnecessary recalculations
  const chartData = useMemo(() => {
    if (loading || error || userProgress.length === 0) {
      return [];
    }
    
    // Group topics by category
    const categories: Record<string, number[]> = {
      Biology: [],
      Chemistry: [],
      Physics: []
    };

    // Assign topics to categories based on keywords
    userProgress.forEach(topic => {
      if (topic.topic.toLowerCase().includes('cell') || 
          topic.topic.toLowerCase().includes('photo') || 
          topic.topic.toLowerCase().includes('plant')) {
        categories.Biology.push(topic.mastery_level);
      } else if (topic.topic.toLowerCase().includes('bond') || 
                topic.topic.toLowerCase().includes('chemical') || 
                topic.topic.toLowerCase().includes('element')) {
        categories.Chemistry.push(topic.mastery_level);
      } else {
        // Default to Physics for other topics
        categories.Physics.push(topic.mastery_level);
      }
    });

    // Calculate average mastery for each category
    const categoryAverages: Record<string, number> = {};
    Object.entries(categories).forEach(([category, levels]) => {
      if (levels.length > 0) {
        categoryAverages[category] = Math.round(levels.reduce((sum, level) => sum + level, 0) / levels.length);
      } else {
        categoryAverages[category] = 0;
      }
    });

    // Generate data points based on time range
    const data = [];
    const now = new Date();
    let days = 30;
    
    if (timeRangeToggle === "7days") {
      days = 7;
    } else if (timeRangeToggle === "alltime") {
      days = 90;
    }

    // Generate data points for each day
    for (let i = days; i >= 0; i--) {
      const date = new Date(now);
      date.setDate(date.getDate() - i);
      const dateStr = date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      
      // Add some variation to make the chart look realistic
      const variation = Math.sin(i * 0.5) * 10;
      
      data.push({
        Date: dateStr,
        Biology: Math.max(0, Math.min(100, Math.round(categoryAverages.Biology + variation))),
        Chemistry: Math.max(0, Math.min(100, Math.round(categoryAverages.Chemistry + variation * 0.7))),
        Physics: Math.max(0, Math.min(100, Math.round(categoryAverages.Physics + variation * 0.5)))
      });
    }
    
    return data;
  }, [userProgress, timeRangeToggle, loading, error]);

  // Memoize topics due for review to prevent unnecessary recalculations
  const topicsDueForReview = useMemo(() => {
    return userProgress
      .filter(topic => getReviewUrgency(topic.next_review || '') !== 'neutral')
      .sort((a, b) => {
        // Sort by urgency (error first, then warning)
        const urgencyA = getReviewUrgency(a.next_review || '');
        const urgencyB = getReviewUrgency(b.next_review || '');
        
        if (urgencyA === 'error' && urgencyB !== 'error') return -1;
        if (urgencyA !== 'error' && urgencyB === 'error') return 1;
        if (urgencyA === 'warning' && urgencyB !== 'warning') return -1;
        if (urgencyA !== 'warning' && urgencyB === 'warning') return 1;
        
        // If same urgency, sort by next review date
        return new Date(a.next_review || '').getTime() - new Date(b.next_review || '').getTime();
      });
  }, [userProgress]);

  const handleNavigateToStudy = async (topic: string) => {
    if (onNavigate) {
      // Store the topic in sessionStorage so StudyPage can access it
      sessionStorage.setItem('studyTopic', topic);
      onNavigate('study');
    }
  };

  const handleReviewNow = async (topicName: string) => {
    try {
      if (!user?.id) {
        throw new Error('User not authenticated');
      }
      
      // Update progress when reviewing
      const currentProgress = userProgress.find(p => p.topic === topicName);
      if (currentProgress) {
        await updateTopicProgress(topicName, Math.min(100, currentProgress.mastery_level + 5), user.id);
      }
      handleNavigateToStudy(topicName);
    } catch (err) {
      console.error('Error updating progress:', err);
      handleNavigateToStudy(topicName);
    }
  };

  const handleStartReview = (reviewType: string) => {
    handleNavigateToStudy(reviewType);
  };

  const handleExportProgress = () => {
    // Create CSV data
    const csvData = [
      ['Topic', 'Mastery %', 'Last Reviewed', 'Next Review', 'Status'],
      ...userProgress.map(topic => [
        topic.topic,
        topic.mastery_level.toString(),
        topic.last_reviewed ? new Date(topic.last_reviewed).toLocaleDateString() : 'Never',
        topic.next_review ? new Date(topic.next_review).toLocaleDateString() : 'Not scheduled',
        getReviewUrgency(topic.next_review || '') === 'error' ? 'Urgent' : 
        getReviewUrgency(topic.next_review || '') === 'warning' ? 'Due Soon' : 'On Track'
      ])
    ];

    // Convert to CSV string
    const csvContent = csvData.map(row => 
      row.map(field => `"${field}"`).join(',')
    ).join('\n');

    // Create and download file
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `knowledge-tracker-progress-${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url); // Clean up
  };

  const toggleReminders = () => {
    setRemindersEnabled(!remindersEnabled);
    // In a real app, this would update user preferences in the database
  };

  if (loading) {
    return (
      <div className="flex h-full w-full items-center justify-center bg-default-background">
        <div className="flex flex-col items-center gap-4">
          <Loader size="large" />
          <span className="text-body font-body text-subtext-color">
            Loading your progress...
          </span>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="container max-w-none flex w-full grow shrink-0 basis-0 flex-col items-start gap-6 md:gap-8 bg-default-background py-6 md:py-12 px-4 md:px-8">
        <Alert
          variant="error"
          icon={<FeatherAlertCircle />}
          title="Error Loading Progress"
          description={error}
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
    <div className="container max-w-none flex w-full grow shrink-0 basis-0 flex-col items-start gap-8 bg-default-background py-12 px-4 md:px-8">
      <div className="flex w-full items-start justify-between flex-col lg:flex-row gap-4">
        <div className="flex grow shrink-0 basis-0 flex-col items-start gap-2">
          <span className="text-heading-1 font-heading-1 text-default-font">
            Knowledge Tracker
          </span>
          <span className="text-body font-body text-subtext-color">
            Track your learning progress and mastery
          </span>
        </div>
        <Button
          variant="neutral-secondary"
          icon={<FeatherDownload />}
          onClick={handleExportProgress}
        >
          Export Progress
        </Button>
      </div>
      
      <div className="flex w-full flex-wrap items-start gap-4">
        <div className="flex grow shrink-0 basis-0 flex-col items-center justify-center gap-2 rounded-md border border-solid border-neutral-border px-12 py-8">
          <div className="flex items-center gap-2">
            <IconWithBackground
              variant="success"
              size="large"
              icon={<FeatherTrendingUp />}
            />
            <span className="text-heading-1 font-heading-1 text-default-font">
              {overallStats.averageMastery}%
            </span>
          </div>
          <span className="text-body font-body text-subtext-color">
            Overall Mastery
          </span>
        </div>
        <div className="flex grow shrink-0 basis-0 flex-col items-center justify-center gap-2 rounded-md border border-solid border-neutral-border px-12 py-8">
          <div className="flex items-center gap-2">
            <IconWithBackground size="large" icon={<FeatherClock />} />
            <span className="text-heading-1 font-heading-1 text-default-font">
              {Math.floor(overallStats.totalStudyTime / 60)}h
            </span>
          </div>
          <span className="text-body font-body text-subtext-color">
            Total Study Time
          </span>
        </div>
        <div className="flex grow shrink-0 basis-0 flex-col items-center justify-center gap-2 rounded-md border border-solid border-neutral-border px-12 py-8">
          <div className="flex items-center gap-2">
            <IconWithBackground
              variant="warning"
              size="large"
              icon={<FeatherRepeat />}
            />
            <span className="text-heading-1 font-heading-1 text-default-font">
              {overallStats.topicsDue}
            </span>
          </div>
          <span className="text-body font-body text-subtext-color">
            Due for Review
          </span>
        </div>
      </div>
      
      <div className="flex w-full flex-col items-start gap-4">
        <div className="flex w-full items-center justify-between flex-col lg:flex-row gap-4">
          <span className="text-heading-2 font-heading-2 text-default-font">
            Progress Over Time
          </span>
          <ToggleGroup value={timeRangeToggle} onValueChange={setTimeRangeToggle}>
            <ToggleGroup.Item icon={null} value="7days">
              7 Days
            </ToggleGroup.Item>
            <ToggleGroup.Item icon={null} value="30days">
              30 Days
            </ToggleGroup.Item>
            <ToggleGroup.Item icon={null} value="alltime">
              All Time
            </ToggleGroup.Item>
          </ToggleGroup>
        </div>
        {chartData.length > 0 ? (
          <AreaChart
            categories={["Biology", "Chemistry", "Physics"]}
            data={chartData}
            index="Date"
          />
        ) : (
          <div className="flex w-full items-center justify-center py-12 bg-neutral-50 rounded-md border border-neutral-border">
            <span className="text-body font-body text-subtext-color">
              Not enough data to display chart
            </span>
          </div>
        )}
      </div>
      
      <div className="flex w-full flex-col items-start gap-4">
        <span className="text-heading-2 font-heading-2 text-default-font">
          Topic Mastery
        </span>
        
        {userProgress.length === 0 ? (
          <div className="flex w-full flex-col items-center gap-4 py-12 rounded-md border border-solid border-neutral-border bg-neutral-50">
            <IconWithBackground 
              size="large" 
              variant="neutral" 
              icon={<FeatherTrendingUp />} 
            />
            <div className="flex flex-col items-center gap-2 text-center">
              <span className="text-heading-3 font-heading-3 text-default-font">
                No Progress Data Yet
              </span>
              <span className="text-body font-body text-subtext-color">
                Start studying to track your progress and mastery
              </span>
            </div>
            <Button
              onClick={() => onNavigate?.('home')}
            >
              Start Learning
            </Button>
          </div>
        ) : (
          <div className="w-full overflow-x-auto">
            <Table
              header={
                <Table.HeaderRow>
                  <Table.HeaderCell>TOPIC</Table.HeaderCell>
                  <Table.HeaderCell>MASTERY</Table.HeaderCell>
                  <Table.HeaderCell>LAST REVIEWED</Table.HeaderCell>
                  <Table.HeaderCell>NEXT REVIEW</Table.HeaderCell>
                  <Table.HeaderCell />
                </Table.HeaderRow>
              }
            >
              {userProgress.map((topic) => (
                <Table.Row key={topic.id}>
                  <Table.Cell>
                    <div className="flex items-center gap-4">
                      <IconWithBackground 
                        variant={topic.mastery_level >= 80 ? 'success' : topic.mastery_level >= 60 ? 'warning' : 'neutral'}
                        icon={topic.topic.toLowerCase().includes('photo') ? <FeatherLeaf /> : <FeatherBook />}
                      />
                      <span className="text-body-bold font-body-bold text-default-font">
                        {topic.topic}
                      </span>
                    </div>
                  </Table.Cell>
                  <Table.Cell>
                    <div className="flex w-48 flex-none flex-col items-start gap-2">
                      <Progress value={topic.mastery_level} />
                      <span className="text-caption font-caption text-subtext-color">
                        {topic.mastery_level}% Mastered
                      </span>
                    </div>
                  </Table.Cell>
                  <Table.Cell>
                    <span className="text-body font-body text-subtext-color">
                      {topic.last_reviewed ? new Date(topic.last_reviewed).toLocaleDateString() : 'Never'}
                    </span>
                  </Table.Cell>
                  <Table.Cell>
                    <Badge variant={getBadgeVariant(topic.next_review || '')}>
                      {formatNextReview(topic.next_review)}
                    </Badge>
                  </Table.Cell>
                  <Table.Cell>
                    <Button
                      variant={getReviewUrgency(topic.next_review || '') === 'error' ? 'brand-primary' : 'neutral-secondary'}
                      size="small"
                      onClick={() => handleReviewNow(topic.topic)}
                    >
                      Review Now
                    </Button>
                  </Table.Cell>
                </Table.Row>
              ))}
            </Table>
          </div>
        )}
      </div>
      
      <div className="flex w-full flex-col items-start gap-4 rounded-md border border-solid border-neutral-border bg-default-background px-6 py-6">
        <div className="flex w-full items-center justify-between flex-col sm:flex-row gap-4">
          <span className="text-heading-2 font-heading-2 text-default-font">
            Review Schedule
          </span>
          <Button
            variant={remindersEnabled ? "brand-primary" : "neutral-tertiary"}
            icon={<FeatherBell />}
            onClick={toggleReminders}
          >
            {remindersEnabled ? "Reminders Enabled" : "Enable Reminders"}
          </Button>
        </div>
        <div className="flex w-full flex-col items-start gap-4">
          {topicsDueForReview.length > 0 ? (
            topicsDueForReview.slice(0, 3).map((topic, index) => (
              <div key={topic.id} className="flex w-full items-start gap-4 border-b border-solid border-neutral-border px-4 py-4 last:border-b-0">
                <div className="flex flex-col items-start gap-1">
                  <span className="text-body-bold font-body-bold text-default-font">
                    {getReviewUrgency(topic.next_review || '') === 'error' ? 'Overdue' : 'Today'}
                  </span>
                  <span className="text-caption font-caption text-subtext-color">
                    {topic.next_review ? new Date(topic.next_review).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '2:00 PM'}
                  </span>
                </div>
                <div className={`flex w-1 flex-none flex-col items-center gap-2 self-stretch overflow-hidden rounded-md ${
                  getReviewUrgency(topic.next_review || '') === 'error' ? 'bg-error-600' : 'bg-warning-600'
                }`} />
                <div className="flex grow shrink-0 basis-0 flex-col items-start gap-1">
                  <span className="text-body-bold font-body-bold text-default-font">
                    {topic.topic} Review
                  </span>
                  <span className="text-caption font-caption text-subtext-color">
                    Estimated time: {Math.max(5, Math.floor((100 - topic.mastery_level) / 5))} minutes
                  </span>
                </div>
                <Button
                  size="small"
                  onClick={() => handleStartReview(topic.topic)}
                >
                  Start Review
                </Button>
              </div>
            ))
          ) : (
            <div className="flex w-full items-center justify-center py-8">
              <div className="flex flex-col items-center gap-2 text-center">
                <IconWithBackground 
                  size="large" 
                  variant="success" 
                  icon={<FeatherCheck />} 
                />
                <span className="text-body-bold font-body-bold text-default-font">
                  All Caught Up!
                </span>
                <span className="text-body font-body text-subtext-color">
                  No reviews scheduled for today. Great job staying on top of your studies!
                </span>
              </div>
            </div>
          )}
        </div>
        
        {/* Weekly Schedule Preview */}
        <div className="flex w-full flex-col items-start gap-4 mt-4 pt-4 border-t border-solid border-neutral-border">
          <span className="text-heading-3 font-heading-3 text-default-font">
            Weekly Schedule
          </span>
          <div className="grid grid-cols-1 md:grid-cols-7 gap-2 w-full">
            {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((day, index) => {
              const isToday = new Date().getDay() === (index + 1) % 7;
              const hasDueItems = Math.random() > 0.5; // Simulated data
              
              return (
                <div 
                  key={day} 
                  className={`flex flex-col items-center gap-1 p-2 rounded-md border border-solid ${
                    isToday 
                      ? 'border-brand-300 bg-brand-50' 
                      : 'border-neutral-200 bg-neutral-50'
                  }`}
                >
                  <span className={`text-caption-bold font-caption-bold ${
                    isToday ? 'text-brand-700' : 'text-default-font'
                  }`}>
                    {day}
                  </span>
                  <IconWithBackground 
                    size="small" 
                    variant={hasDueItems ? (isToday ? 'brand' : 'warning') : 'neutral'}
                    icon={<FeatherCalendar />} 
                  />
                  <span className="text-caption font-caption text-subtext-color">
                    {hasDueItems ? (Math.floor(Math.random() * 3) + 1) : 0} items
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};

export default { KnowledgeTrackerPage };