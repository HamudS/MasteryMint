import { supabase } from '../lib/supabase'
import { Quiz } from '../types/database'
import { getCachedOrFetch, cacheData, invalidateCache } from '../utils/cacheUtils'

export const quizzesService = {
  // Get all quizzes for the current user
  async getQuizzes(): Promise<Quiz[]> {
    try {
      const { data: userData } = await supabase.auth.getUser();
      const userId = userData?.user?.id;
      
      // If user is not authenticated, return empty array
      if (!userId) {
        return [];
      }
      
      // Use cache with userId as part of the key
      const cacheKey = `quizzes_${userId}`;
      
      return await getCachedOrFetch(
        cacheKey,
        async () => {
          const { data, error } = await supabase
            .from('quizzes')
            .select('*')
            .eq('user_id', userId)
            .order('created_at', { ascending: false });

          if (error) {
            console.error('Error fetching quizzes:', error);
            throw error;
          }

          return data || [];
        },
        10 * 60 * 1000 // 10 minutes cache TTL
      );
    } catch (error) {
      console.error('Error in getQuizzes:', error);
      return [];
    }
  },

  // Get a specific quiz
  async getQuiz(id: string): Promise<Quiz | null> {
    // Use cache with quiz id as key
    const cacheKey = `quiz_${id}`;
    
    return await getCachedOrFetch(
      cacheKey,
      async () => {
        const { data, error } = await supabase
          .from('quizzes')
          .select('*')
          .eq('id', id)
          .single();

        if (error && error.code !== 'PGRST116') { // PGRST116 is "not found"
          console.error('Error fetching quiz:', error);
          throw error;
        }

        return data;
      },
      15 * 60 * 1000 // 15 minutes cache TTL
    );
  },

  // Create a new quiz
  async createQuiz(quiz: Omit<Quiz, 'id' | 'created_at' | 'updated_at'>): Promise<Quiz> {
    try {
      const { data, error } = await supabase
        .from('quizzes')
        .insert([quiz])
        .select()
        .single();

      if (error) {
        console.error('Error creating quiz:', error);
        throw error;
      }

      // Invalidate the quizzes list cache
      if (quiz.user_id) {
        invalidateCache(`quizzes_${quiz.user_id}`);
      }
      
      // Cache the new quiz
      if (data) {
        cacheData(`quiz_${data.id}`, data);
      }

      return data;
    } catch (error) {
      console.error('Error in createQuiz:', error);
      throw error;
    }
  },

  // Update quiz results
  async updateQuizResults(id: string, score: number, totalQuestions: number, timeSpent: number): Promise<Quiz> {
    try {
      const { data, error } = await supabase
        .from('quizzes')
        .update({
          score,
          total_questions: totalQuestions,
          completed_at: new Date().toISOString(),
          time_spent: timeSpent
        })
        .eq('id', id)
        .select()
        .single();

      if (error) {
        console.error('Error updating quiz results:', error);
        throw error;
      }

      // Update the cache for this quiz
      if (data) {
        cacheData(`quiz_${id}`, data);
        // Also invalidate the quizzes list cache
        if (data.user_id) {
          invalidateCache(`quizzes_${data.user_id}`);
        }
      }

      return data;
    } catch (error) {
      console.error('Error in updateQuizResults:', error);
      throw error;
    }
  },

  // Delete a quiz
  async deleteQuiz(id: string): Promise<void> {
    try {
      // Get the quiz first to know the user_id for cache invalidation
      const { data: quiz } = await supabase
        .from('quizzes')
        .select('user_id')
        .eq('id', id)
        .single();
        
      const { error } = await supabase
        .from('quizzes')
        .delete()
        .eq('id', id);

      if (error) {
        console.error('Error deleting quiz:', error);
        throw error;
      }

      // Invalidate caches
      invalidateCache(`quiz_${id}`);
      if (quiz?.user_id) {
        invalidateCache(`quizzes_${quiz.user_id}`);
      }
    } catch (error) {
      console.error('Error in deleteQuiz:', error);
      throw error;
    }
  }
};