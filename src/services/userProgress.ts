import { supabase } from '../lib/supabase'
import { UserProgress } from '../types/database'
import { getCachedOrFetch, cacheData, invalidateCache } from '../utils/cacheUtils'

export const userProgressService = {
  // Get all progress for the current user
  async getUserProgress(): Promise<UserProgress[]> {
    try {
      const { data: userData } = await supabase.auth.getUser();
      const userId = userData?.user?.id;
      
      // If user is not authenticated, return empty array
      if (!userId) {
        return [];
      }
      
      // Use cache with userId as part of the key
      const cacheKey = `user_progress_${userId}`;
      
      return await getCachedOrFetch(
        cacheKey,
        async () => {
          const { data, error } = await supabase
            .from('user_progress')
            .select('*')
            .eq('user_id', userId)
            .order('mastery_level', { ascending: false });

          if (error) {
            console.error('Error fetching user progress:', error);
            throw error;
          }

          return data || [];
        },
        5 * 60 * 1000 // 5 minutes cache TTL
      );
    } catch (error) {
      console.error('Error in getUserProgress:', error);
      return [];
    }
  },

  // Get progress for a specific topic
  async getTopicProgress(topic: string): Promise<UserProgress | null> {
    try {
      const { data: userData } = await supabase.auth.getUser();
      const userId = userData?.user?.id;
      
      // If user is not authenticated, return null
      if (!userId) {
        return null;
      }
      
      // Use cache with userId and topic as key
      const cacheKey = `topic_progress_${userId}_${topic}`;
      
      return await getCachedOrFetch(
        cacheKey,
        async () => {
          const { data, error } = await supabase
            .from('user_progress')
            .select('*')
            .eq('user_id', userId)
            .eq('topic', topic)
            .single();

          if (error && error.code !== 'PGRST116') { // PGRST116 is "not found"
            console.error('Error fetching topic progress:', error);
            throw error;
          }

          return data;
        },
        5 * 60 * 1000 // 5 minutes cache TTL
      );
    } catch (error) {
      console.error('Error in getTopicProgress:', error);
      return null;
    }
  },

  // Update or create progress for a topic
  async updateTopicProgress(topic: string, masteryLevel: number, userId: string): Promise<UserProgress> {
    try {
      const now = new Date().toISOString();
      const nextReview = new Date();
      
      // Calculate next review based on mastery level
      const daysUntilReview = Math.max(1, Math.floor(masteryLevel / 20)); // 1-5 days based on mastery
      nextReview.setDate(nextReview.getDate() + daysUntilReview);

      const { data, error } = await supabase
        .from('user_progress')
        .upsert({
          user_id: userId,
          topic,
          mastery_level: masteryLevel,
          last_reviewed: now,
          next_review: nextReview.toISOString()
        }, {
          onConflict: 'user_id,topic'
        })
        .select()
        .single();

      if (error) {
        console.error('Error updating topic progress:', error);
        throw error;
      }

      // Invalidate caches
      invalidateCache(`topic_progress_${userId}_${topic}`);
      invalidateCache(`user_progress_${userId}`);
      invalidateCache(`topics_due_${userId}`);
      invalidateCache(`overall_stats_${userId}`);
      
      // Update the cache with new data
      if (data) {
        cacheData(`topic_progress_${userId}_${topic}`, data);
      }

      return data;
    } catch (error) {
      console.error('Error in updateTopicProgress:', error);
      throw error;
    }
  },

  // Get topics due for review
  async getTopicsDueForReview(): Promise<UserProgress[]> {
    try {
      const { data: userData } = await supabase.auth.getUser();
      const userId = userData?.user?.id;
      
      // If user is not authenticated, return empty array
      if (!userId) {
        return [];
      }
      
      // Use cache with userId as part of the key
      const cacheKey = `topics_due_${userId}`;
      
      return await getCachedOrFetch(
        cacheKey,
        async () => {
          const now = new Date().toISOString();
          
          const { data, error } = await supabase
            .from('user_progress')
            .select('*')
            .eq('user_id', userId)
            .lte('next_review', now)
            .order('next_review', { ascending: true });

          if (error) {
            console.error('Error fetching topics due for review:', error);
            throw error;
          }

          return data || [];
        },
        2 * 60 * 1000 // 2 minutes cache TTL (shorter for due items that change frequently)
      );
    } catch (error) {
      console.error('Error in getTopicsDueForReview:', error);
      return [];
    }
  },

  // Get overall statistics
  async getOverallStats(): Promise<{
    totalTopics: number
    averageMastery: number
    topicsDue: number
    totalStudyTime: number
  }> {
    try {
      const { data: userData } = await supabase.auth.getUser();
      const userId = userData?.user?.id;
      
      // If user is not authenticated, return default stats
      if (!userId) {
        return {
          totalTopics: 0,
          averageMastery: 0,
          topicsDue: 0,
          totalStudyTime: 0
        };
      }
      
      // Use cache with userId as part of the key
      const cacheKey = `overall_stats_${userId}`;
      
      return await getCachedOrFetch(
        cacheKey,
        async () => {
          const { data, error } = await supabase
            .from('user_progress')
            .select('mastery_level, next_review, study_time')
            .eq('user_id', userId);

          if (error) {
            console.error('Error fetching overall stats:', error);
            throw error;
          }

          const totalTopics = data?.length || 0;
          const averageMastery = totalTopics > 0 
            ? Math.round(data.reduce((sum, item) => sum + item.mastery_level, 0) / totalTopics)
            : 0;
          
          const now = new Date().toISOString();
          const topicsDue = data?.filter(item => item.next_review <= now).length || 0;

          // Calculate total study time from records or use default
          const totalStudyTime = data?.reduce((sum, item) => sum + (item.study_time || 0), 0) || totalTopics * 30;

          return {
            totalTopics,
            averageMastery,
            topicsDue,
            totalStudyTime
          };
        },
        5 * 60 * 1000 // 5 minutes cache TTL
      );
    } catch (error) {
      console.error('Error in getOverallStats:', error);
      return {
        totalTopics: 0,
        averageMastery: 0,
        topicsDue: 0,
        totalStudyTime: 0
      };
    }
  },
  
  // Add study time to a topic
  async addStudyTime(topic: string, minutes: number): Promise<void> {
    try {
      const { data: userData } = await supabase.auth.getUser();
      const userId = userData?.user?.id;
      
      // If user is not authenticated, return
      if (!userId) {
        return;
      }
      
      // Get current progress for this topic
      const { data: existingProgress } = await supabase
        .from('user_progress')
        .select('study_time')
        .eq('user_id', userId)
        .eq('topic', topic)
        .single();
      
      if (existingProgress) {
        // Update existing record
        const newStudyTime = (existingProgress.study_time || 0) + minutes;
        
        await supabase
          .from('user_progress')
          .update({ study_time: newStudyTime })
          .eq('user_id', userId)
          .eq('topic', topic);
          
        // Invalidate caches
        invalidateCache(`topic_progress_${userId}_${topic}`);
        invalidateCache(`user_progress_${userId}`);
        invalidateCache(`overall_stats_${userId}`);
      } else {
        // Create new record with default values
        await supabase
          .from('user_progress')
          .insert({
            user_id: userId,
            topic,
            mastery_level: 10, // Starting mastery level
            study_time: minutes,
            last_reviewed: new Date().toISOString(),
            next_review: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString() // Next day
          });
          
        // Invalidate caches
        invalidateCache(`user_progress_${userId}`);
        invalidateCache(`overall_stats_${userId}`);
      }
    } catch (error) {
      console.error('Error adding study time:', error);
    }
  }
};