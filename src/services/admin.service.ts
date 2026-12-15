import { supabase } from '@/lib/supabase'
import type { AdministrationMetrics, AdminTaskSummary } from '@/types/domain'

export const adminService = {
  async promoteToTeacher(email: string) {
    const { error } = await supabase.rpc('promote_user_to_teacher', { p_email: email })
    if (error) throw error
  },
  async getMetrics(): Promise<AdministrationMetrics> {
    const { data, error } = await supabase.rpc('get_administration_metrics')
    if (error) throw error
    const metrics = data?.[0]
    if (!metrics) throw new Error('Supabase no devolvió las métricas administrativas.')
    return {
      registeredStudents: metrics.registered_students,
      registeredTeachers: metrics.registered_teachers,
      publishedCourses: metrics.published_courses,
      topics: metrics.topics,
      publishedExercises: metrics.published_exercises,
      assignedTasks: metrics.assigned_tasks,
      savedSubmissions: metrics.saved_submissions,
      pendingReviews: metrics.pending_reviews,
      publishedRevisions: metrics.published_revisions,
    }
  },
  async listTasks(): Promise<AdminTaskSummary[]> {
    const { data, error } = await supabase
      .from('tasks')
      .select('id,title,description,due_at,published,created_at')
      .order('created_at', { ascending: false })
    if (error) throw error
    return data ?? []
  },
}
