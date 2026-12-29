import { useEffect, useState } from 'react';
import { studyPageContentService } from '../services/studyPageContent';
import { StudyPageContent } from '../types/database';

export const useStudyPageContent = (moduleId?: string) => {
  const [pageContent, setPageContent] = useState<StudyPageContent | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let current = true;
    setLoading(true);
    (async () => {
      const content = moduleId ? await studyPageContentService.getStudyPageContent(moduleId) : null;
      if (!current) return;
      setPageContent(content);
      setLoading(false);
    })();
    return () => {
      current = false;
    };
  }, [moduleId]);

  return { pageContent, loading };
};
