import { defineStore } from 'pinia'
import { tasksService } from '@/services/tasks.service'
import type { TaskExerciseOption } from '@/types/domain'

export const useTaskContentStore = defineStore('task-content', {
  state: () => ({ availableExercises: null as TaskExerciseOption[] | null }),
  actions: {
    async getAvailableExercises(): Promise<TaskExerciseOption[]> {
      if (this.availableExercises) return this.availableExercises
      this.availableExercises = await tasksService.listAvailableExercises()
      return this.availableExercises
    },
    invalidateAvailableExercises() {
      this.availableExercises = null
    },
  },
})
