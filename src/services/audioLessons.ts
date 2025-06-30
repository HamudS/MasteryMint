import { supabase } from "../lib/supabase";
import { AudioLesson } from "../types/database";
import {
  getCachedOrFetch,
  cacheData,
  invalidateCache,
} from "../utils/cacheUtils";

export const audioLessonsService = {
  // Get all audio lessons for the current user
  async getAudioLessons(): Promise<AudioLesson[]> {
    try {
      const { data: userData } = await supabase.auth.getUser();
      const userId = userData?.user?.id;

      if (!userId) {
        return [];
      }

      const cacheKey = `audio_lessons_${userId}`;

      return await getCachedOrFetch(
        cacheKey,
        async () => {
          const { data, error } = await supabase
            .from("audio_lessons")
            .select("*")
            .eq("user_id", userId)
            .order("created_at", { ascending: false });

          if (error) {
            console.error("Error fetching audio lessons:", error);
            throw error;
          }

          return data || [];
        },
        10 * 60 * 1000 // 10 minutes cache TTL
      );
    } catch (error) {
      console.error("Error in getAudioLessons:", error);
      return [];
    }
  },

  // Get a specific audio lesson
  async getAudioLesson(id: string): Promise<AudioLesson | null> {
    const cacheKey = `audio_lesson_${id}`;

    return await getCachedOrFetch(
      cacheKey,
      async () => {
        const { data, error } = await supabase
          .from("audio_lessons")
          .select("*")
          .eq("id", id)
          .single();

        if (error) {
          console.error("Error fetching audio lesson:", error);
          throw error;
        }

        return data;
      },
      15 * 60 * 1000 // 15 minutes cache TTL
    );
  },

  // Create a new audio lesson
  async createAudioLesson(
    lesson: Omit<AudioLesson, "id" | "user_id" | "created_at" | "updated_at">
  ): Promise<AudioLesson> {
    try {
      const { data: userData } = await supabase.auth.getUser();
      const userId = userData?.user?.id;

      if (!userId) {
        throw new Error("User must be authenticated to create audio lessons");
      }

      const { data, error } = await supabase
        .from("audio_lessons")
        .insert([{ ...lesson, user_id: userId }])
        .select()
        .single();

      if (error) {
        console.error("Error creating audio lesson:", error);
        throw error;
      }

      invalidateCache(`audio_lessons_${userId}`);

      if (data) {
        cacheData(`audio_lesson_${data.id}`, data);
      }

      return data;
    } catch (error) {
      console.error("Error in createAudioLesson:", error);
      throw error;
    }
  },

  // CORRECTED updateProgress function
  async updateProgress(id: string, progress: number): Promise<void> {
    try {
      const { data, error } = await supabase
        .from("audio_lessons")
        .update({
          progress,
          last_played: new Date().toISOString(),
        })
        .eq("id", id)
        .select("user_id"); // REMOVED .single()

      if (error) {
        console.error("Error updating audio lesson progress:", error);
        throw error;
      }

      if (data && data.length > 0) {
        const userId = data[0].user_id;
        invalidateCache(`audio_lesson_${id}`);
        if (userId) {
          invalidateCache(`audio_lessons_${userId}`);
        }
      }
    } catch (error) {
      console.error("Error in updateProgress:", error);
      throw error;
    }
  },

  // Delete an audio lesson
  async deleteAudioLesson(id: string): Promise<void> {
    try {
      const { data: lesson } = await supabase
        .from("audio_lessons")
        .select("user_id")
        .eq("id", id)
        .single();

      const { error } = await supabase
        .from("audio_lessons")
        .delete()
        .eq("id", id);

      if (error) {
        console.error("Error deleting audio lesson:", error);
        throw error;
      }

      invalidateCache(`audio_lesson_${id}`);
      if (lesson?.user_id) {
        invalidateCache(`audio_lessons_${lesson.user_id}`);
      }
    } catch (error) {
      console.error("Error in deleteAudioLesson:", error);
      throw error;
    }
  },
};
