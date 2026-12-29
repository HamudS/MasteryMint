import { useCallback, useEffect, useState } from 'react'
import { quizzesService } from '../services/quizzes'
import { Quiz, QuizQuestion } from '../types/database'

export const useQuizzes = () => {
  const [quizzes, setQuizzes] = useState<Quiz[]>([])
  const [loading, setLoading] = useState(true)

  const refetch = useCallback(async () => {
    setQuizzes(await quizzesService.getQuizzes())
    setLoading(false)
  }, [])

  useEffect(() => {
    refetch()
  }, [refetch])

  const createQuiz = async (title: string, questions: QuizQuestion[]) => {
    const quiz = await quizzesService.createQuiz(title, questions)
    await refetch()
    return quiz
  }

  return { quizzes, loading, refetch, createQuiz }
}
