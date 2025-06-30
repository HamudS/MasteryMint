import { useState, useEffect, useCallback } from 'react';
import { studyPageContentService } from '../services/studyPageContent';
import { StudyPageContent } from '../types/database';

export const useStudyPageContent = (moduleId?: string) => {
  const [pageContent, setPageContent] = useState<StudyPageContent | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Memoize the fetch function to prevent unnecessary re-renders
  const fetchContent = useCallback(async () => {
    if (!moduleId) {
      setPageContent(null);
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      const content = await studyPageContentService.getStudyPageContent(moduleId);
      setPageContent(content);
      setError(null);
    } catch (err) {
      console.error('Error fetching study page content:', err);
      setError('Failed to load study content');
    } finally {
      setLoading(false);
    }
  }, [moduleId]);

  useEffect(() => {
    fetchContent();
  }, [fetchContent]);

  const saveContent = async (newContent: any) => {
    if (!moduleId) {
      throw new Error('Module ID is required to save content');
    }

    try {
      const savedContent = await studyPageContentService.saveStudyPageContent(moduleId, newContent);
      setPageContent(savedContent);
      return savedContent;
    } catch (err) {
      console.error('Error saving study page content:', err);
      throw err;
    }
  };

  return {
    pageContent,
    loading,
    error,
    refetch: fetchContent,
    saveContent
  };
};