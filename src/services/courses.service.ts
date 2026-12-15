import { supabase } from '@/lib/supabase'
import type {
  Course,
  CourseCatalogItem,
  CourseExercisePreview,
  Exercise,
  ExerciseStep,
  Topic,
} from '@/types/domain'

const check = (error: Error | null) => {
  if (error) throw error
}

export const coursesService = {
  async listCourses(): Promise<Course[]> {
    const { data, error } = await supabase
      .from('courses')
      .select('id,name,slug,description,published')
      .order('name')
    check(error)
    return data ?? []
  },
  async listCourseCatalog(): Promise<CourseCatalogItem[]> {
    const { data: courses, error: coursesError } = await supabase
      .from('courses')
      .select('id,name,slug,description,published')
      .eq('published', true)
      .order('name')
    check(coursesError)
    if (!courses?.length) return []
    const courseIds = courses.map((course: Course) => course.id)
    const { data: topics, error: topicsError } = await supabase
      .from('topics')
      .select('*')
      .in('course_id', courseIds)
      .order('name')
    check(topicsError)
    const topicIds = (topics ?? []).map((topic: Topic) => topic.id)
    const { data: exercises, error: exercisesError } = topicIds.length
      ? await supabase
          .from('exercises')
          .select('*')
          .in('topic_id', topicIds)
          .eq('published', true)
          .lt('difficulty', 3)
      : { data: [] as Exercise[], error: null }
    check(exercisesError)
    const topicsByCourse = new Map<string, Topic[]>()
    for (const topic of topics ?? []) {
      const courseTopics = topicsByCourse.get(topic.course_id) ?? []
      courseTopics.push(topic)
      topicsByCourse.set(topic.course_id, courseTopics)
    }
    const topicById = new Map((topics ?? []).map((topic: Topic) => [topic.id, topic]))
    const exercisesByCourse = new Map<string, CourseExercisePreview[]>()
    for (const exercise of exercises ?? []) {
      const topic = topicById.get(exercise.topic_id)
      if (!topic) continue
      const courseExercises = exercisesByCourse.get(topic.course_id) ?? []
      courseExercises.push({ ...exercise, topicName: topic.name })
      exercisesByCourse.set(topic.course_id, courseExercises)
    }
    return courses.map((course: Course) => ({
      course,
      topics: topicsByCourse.get(course.id) ?? [],
      exercises: this.pickRandomExercises(exercisesByCourse.get(course.id) ?? [], 2),
    }))
  },
  pickRandomExercises(exercises: CourseExercisePreview[], limit: number): CourseExercisePreview[] {
    const shuffled = [...exercises]
    for (let index = shuffled.length - 1; index > 0; index -= 1) {
      const randomIndex = Math.floor(Math.random() * (index + 1))
      ;[shuffled[index], shuffled[randomIndex]] = [shuffled[randomIndex], shuffled[index]]
    }
    return shuffled.slice(0, limit)
  },
  async getCourse(slug: string): Promise<Course | null> {
    const { data, error } = await supabase
      .from('courses')
      .select('id,name,slug,description,published')
      .eq('slug', slug)
      .maybeSingle()
    check(error)
    return data
  },
  async listTopics(courseId: string): Promise<Topic[]> {
    const { data, error } = await supabase
      .from('topics')
      .select('*')
      .eq('course_id', courseId)
      .order('name')
    check(error)
    return data ?? []
  },
  async listExercises(topicId: string): Promise<Exercise[]> {
    const { data, error } = await supabase
      .from('exercises')
      .select('*')
      .eq('topic_id', topicId)
      .order('created_at')
    check(error)
    return data ?? []
  },
  async getExercise(id: string): Promise<Exercise | null> {
    const { data, error } = await supabase.from('exercises').select('*').eq('id', id).maybeSingle()
    check(error)
    return data
  },
  async getSteps(exerciseId: string): Promise<ExerciseStep[]> {
    const { data, error } = await supabase.rpc('get_exercise_steps', { p_exercise_id: exerciseId })
    check(error)
    return data ?? []
  },
  async createCourse(input: { name: string; description?: string }, userId: string) {
    const { data, error } = await supabase
      .from('courses')
      .insert({ ...input, created_by: userId })
      .select()
      .single()
    check(error)
    return data
  },
  async createTopic(input: { courseId: string; name: string; description?: string }) {
    const { data, error } = await supabase
      .from('topics')
      .insert({
        course_id: input.courseId,
        name: input.name,
        description: input.description || null,
      })
      .select()
      .single()
    check(error)
    return data
  },
  async createExercise(input: {
    topicId: string
    title: string
    statementLatex: string
    explanationLatex: string
    difficulty: number
    answerLatex?: string
    published: boolean
  }) {
    const { data, error } = await supabase
      .from('exercises')
      .insert({
        topic_id: input.topicId,
        title: input.title,
        statement_latex: input.statementLatex,
        explanation_latex: input.explanationLatex,
        difficulty: input.difficulty,
        answer_latex: input.answerLatex || null,
        published: input.published,
      })
      .select()
      .single()
    check(error)
    return data
  },
}
