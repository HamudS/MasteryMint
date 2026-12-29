import { useCallback, useEffect, useState } from 'react'
import { audioLessonsService } from '../services/audioLessons'
import { AudioLesson } from '../types/database'

export const useAudioLessons = () => {
  const [audioLessons, setAudioLessons] = useState<AudioLesson[]>([])
  const [loading, setLoading] = useState(true)

  const refetch = useCallback(async () => {
    setAudioLessons(await audioLessonsService.getAudioLessons())
    setLoading(false)
  }, [])

  useEffect(() => {
    refetch()
  }, [refetch])

  const createAudioLesson = async (lesson: Pick<AudioLesson, 'title' | 'content' | 'duration'>) => {
    const created = await audioLessonsService.createAudioLesson(lesson)
    await refetch()
    return created
  }

  const updateProgress = useCallback(async (id: string, progress: number) => {
    await audioLessonsService.updateProgress(id, progress)
    await refetch()
  }, [refetch])

  return { audioLessons, loading, createAudioLesson, updateProgress }
}
