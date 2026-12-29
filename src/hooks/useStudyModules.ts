import { useCallback, useEffect, useState } from 'react'
import { studyModulesService } from '../services/studyModules'
import { StudyModule } from '../types/database'

export const useStudyModules = () => {
  const [studyModules, setStudyModules] = useState<StudyModule[]>([])
  const [loading, setLoading] = useState(true)

  const refetch = useCallback(async () => {
    setStudyModules(await studyModulesService.getStudyModules())
    setLoading(false)
  }, [])

  useEffect(() => {
    refetch()
  }, [refetch])

  const updateProgress = useCallback(async (id: string, progress: number) => {
    await studyModulesService.updateProgress(id, progress)
    await refetch()
  }, [refetch])

  return { studyModules, loading, refetch, updateProgress }
}
