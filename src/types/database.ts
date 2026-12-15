export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string
          first_name: string
          last_name: string | null
          phone: string | null
          role: 'student' | 'teacher' | 'administrator'
          created_at: string
        }
        Insert: never
        Update: { first_name?: string; last_name?: string | null; phone?: string | null }
      }
      courses: {
        Row: {
          id: string
          name: string
          slug: string
          description: string | null
          published: boolean
          created_by: string | null
          created_at: string
        }
        Insert: {
          name: string
          slug: string
          description?: string | null
          published?: boolean
          created_by: string
        }
        Update: Partial<Omit<Database['public']['Tables']['courses']['Insert'], 'created_by'>>
      }
      topics: {
        Row: {
          id: string
          course_id: string
          name: string
          slug: string
          description: string | null
        }
        Insert: { course_id: string; name: string; slug: string; description?: string | null }
        Update: Partial<Database['public']['Tables']['topics']['Insert']>
      }
      exercises: {
        Row: {
          id: string
          topic_id: string
          title: string
          statement_latex: string
          explanation_latex: string
          difficulty: number
          answer_latex: string | null
          published: boolean
          created_at: string
          updated_at: string
        }
        Insert: {
          topic_id: string
          title: string
          statement_latex: string
          explanation_latex: string
          difficulty: number
          answer_latex?: string | null
          published?: boolean
        }
        Update: Partial<Database['public']['Tables']['exercises']['Insert']>
      }
      exercise_steps: {
        Row: { id: string; exercise_id: string; position: number; content_latex: string }
        Insert: { exercise_id: string; position: number; content_latex: string }
        Update: Partial<Database['public']['Tables']['exercise_steps']['Insert']>
      }
      tasks: {
        Row: {
          id: string
          title: string
          description: string | null
          due_at: string | null
          published: boolean
          created_by: string | null
          created_at: string
        }
        Insert: {
          title: string
          description?: string | null
          due_at?: string | null
          published?: boolean
          created_by: string
        }
        Update: Partial<Omit<Database['public']['Tables']['tasks']['Insert'], 'created_by'>>
      }
      task_assignments: {
        Row: {
          id: string
          task_id: string
          student_id: string
          assigned_by: string | null
          assigned_at: string
          due_at: string | null
          notes: string | null
        }
        Insert: {
          task_id: string
          student_id: string
          assigned_by: string
          due_at?: string | null
          notes?: string | null
        }
        Update: never
      }
      task_submissions: {
        Row: {
          id: string
          assignment_id: string
          status: 'draft' | 'under_review' | 'reviewed'
          content_latex: string | null
          student_notes: string | null
          requested_review_at: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          assignment_id: string
          content_latex?: string | null
          student_notes?: string | null
        }
        Update: {
          status?: 'draft' | 'under_review' | 'reviewed'
          content_latex?: string | null
          student_notes?: string | null
          requested_review_at?: string | null
        }
      }
      task_revisions: {
        Row: {
          id: string
          submission_id: string
          teacher_id: string
          correction_latex: string
          teacher_feedback: string | null
          score: number | null
          created_at: string
        }
        Insert: {
          submission_id: string
          teacher_id: string
          correction_latex: string
          teacher_feedback?: string | null
          score?: number | null
        }
        Update: never
      }
      task_exercises: {
        Row: { task_id: string; exercise_id: string; position: number }
        Insert: { task_id: string; exercise_id: string; position?: number }
        Update: never
      }
    }
    Views: Record<string, never>
    Functions: {
      get_exercise_steps: {
        Args: { p_exercise_id: string }
        Returns: Array<{ id: string; exercise_id: string; position: number; content_latex: string }>
      }
    }
    Enums: Record<string, never>
    CompositeTypes: Record<string, never>
  }
}
