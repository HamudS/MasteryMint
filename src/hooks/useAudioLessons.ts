import { useState, useEffect } from 'react'
import { audioLessonsService } from '../services/audioLessons'
import { AudioLesson } from '../types/database'

export const useAudioLessons = () => {
  const [audioLessons, setAudioLessons] = useState<AudioLesson[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchAudioLessons = async () => {
    try {
      setLoading(true)
      const lessons = await audioLessonsService.getAudioLessons()
      setAudioLessons(lessons)
      setError(null)
      
      // Load progress from localStorage
      loadLocalProgress(lessons);
    } catch (err) {
      console.error('Error fetching audio lessons:', err)
      setError('Failed to load audio lessons')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchAudioLessons()
  }, [])
  
  // Load progress from localStorage
  const loadLocalProgress = (lessons: AudioLesson[]) => {
    try {
      lessons.forEach(lesson => {
        const key = `audio_progress_${lesson.id}`;
        const savedProgress = localStorage.getItem(key);
        if (savedProgress) {
          const progress = parseInt(savedProgress, 10);
          if (!isNaN(progress) && progress !== lesson.progress) {
            // Update local state with saved progress
            setAudioLessons(prev => 
              prev.map(l => 
                l.id === lesson.id ? { ...l, progress } : l
              )
            );
          }
        }
      });
    } catch (err) {
      console.error('Error loading local audio progress:', err);
    }
  };

  const createAudioLesson = async (lessonData: Omit<AudioLesson, 'id' | 'user_id' | 'created_at' | 'updated_at'>) => {
    try {
      const newLesson = await audioLessonsService.createAudioLesson(lessonData)
      setAudioLessons(prev => [newLesson, ...prev])
      return newLesson
    } catch (err) {
      console.error('Error creating audio lesson:', err)
      throw err
    }
  }

  const updateProgress = async (id: string, progress: number) => {
    try {
      // Save progress to localStorage first for immediate feedback
      localStorage.setItem(`audio_progress_${id}`, progress.toString());
      
      // Update local state optimistically
      setAudioLessons(prev => 
        prev.map(lesson => 
          lesson.id === id 
            ? { ...lesson, progress, last_played: new Date().toISOString() }
            : lesson
        )
      );
      
      // Then update in the database
      await audioLessonsService.updateProgress(id, progress)
    } catch (err) {
      console.error('Error updating audio lesson progress:', err)
      throw err
    }
  }

  return {
    audioLessons,
    loading,
    error,
    refetch: fetchAudioLessons,
    createAudioLesson,
    updateProgress
  }
}