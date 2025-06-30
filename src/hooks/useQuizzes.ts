import { useState, useEffect } from 'react'
import { quizzesService } from '../services/quizzes'
import { Quiz } from '../types/database'

export const useQuizzes = () => {
  const [quizzes, setQuizzes] = useState<Quiz[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchQuizzes = async () => {
    try {
      setLoading(true)
      const quizData = await quizzesService.getQuizzes()
      setQuizzes(quizData)
      setError(null)
    } catch (err) {
      console.error('Error fetching quizzes:', err)
      setError('Failed to load quizzes')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchQuizzes()
    
    // Load cached quiz results from localStorage
    loadLocalQuizResults();
  }, [])
  
  // Load quiz results from localStorage
  const loadLocalQuizResults = () => {
    try {
      const savedResults = localStorage.getItem('studyModuleQuizResults');
      if (savedResults) {
        const parsedResults = JSON.parse(savedResults);
        
        // Update quizzes with local results if they exist
        setQuizzes(prevQuizzes => {
          return prevQuizzes.map(quiz => {
            const localResult = parsedResults[quiz.id];
            if (localResult) {
              return {
                ...quiz,
                score: localResult.score,
                total_questions: localResult.totalQuestions,
                completed_at: localResult.completedAt,
                time_spent: localResult.timeSpent
              };
            }
            return quiz;
          });
        });
      }
    } catch (err) {
      console.error('Error loading cached quiz results:', err);
    }
  };

  const createQuiz = async (quizData: Omit<Quiz, 'id' | 'created_at' | 'updated_at'>) => {
    try {
      const newQuiz = await quizzesService.createQuiz(quizData)
      setQuizzes(prev => [newQuiz, ...prev])
      return newQuiz
    } catch (err) {
      console.error('Error creating quiz:', err)
      throw err
    }
  }

  const updateQuizResults = async (id: string, score: number, totalQuestions: number, timeSpent: number, isStudyModuleQuiz: boolean = false) => {
    try {
      // If this is a study module quiz, store results in localStorage
      if (isStudyModuleQuiz) {
        const completedAt = new Date().toISOString();
        
        // Save to localStorage
        const savedResults = localStorage.getItem('studyModuleQuizResults');
        const existingResults = savedResults ? JSON.parse(savedResults) : {};
        const updatedResults = {
          ...existingResults,
          [id]: {
            score,
            totalQuestions,
            timeSpent,
            completedAt
          }
        };
        localStorage.setItem('studyModuleQuizResults', JSON.stringify(updatedResults));
        
        // Update local state
        setQuizzes(prev => 
          prev.map(quiz => 
            quiz.id === id 
              ? {
                  ...quiz,
                  score,
                  total_questions: totalQuestions,
                  time_spent: timeSpent,
                  completed_at: completedAt
                }
              : quiz
          )
        );
        
        return null;
      }

      // For regular quizzes, update in the database
      const updatedQuiz = await quizzesService.updateQuizResults(id, score, totalQuestions, timeSpent)
      setQuizzes(prev => 
        prev.map(quiz => quiz.id === id ? updatedQuiz : quiz)
      )
      return updatedQuiz
    } catch (err) {
      console.error('Error updating quiz results:', err)
      throw err
    }
  }

  return {
    quizzes,
    loading,
    error,
    refetch: fetchQuizzes,
    createQuiz,
    updateQuizResults
  }
}