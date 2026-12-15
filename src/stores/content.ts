import { defineStore } from 'pinia'
import { coursesService } from '@/services/courses.service'
import type { Course, CourseCatalogItem, Exercise, Topic } from '@/types/domain'

export const useContentStore = defineStore('content', {
  state: () => ({
    courses: null as Course[] | null,
    catalog: null as CourseCatalogItem[] | null,
    topicsByCourse: {} as Record<string, Topic[]>,
    exercisesByTopic: {} as Record<string, Exercise[]>,
  }),
  actions: {
    async getCourses(): Promise<Course[]> {
      if (this.courses) return this.courses
      this.courses = await coursesService.listCourses()
      return this.courses
    },
    async getCourse(slug: string): Promise<Course | null> {
      const cachedCourse = this.courses?.find((course) => course.slug === slug)
      if (cachedCourse) return cachedCourse
      return coursesService.getCourse(slug)
    },
    async getTopics(courseId: string): Promise<Topic[]> {
      if (Object.hasOwn(this.topicsByCourse, courseId)) return this.topicsByCourse[courseId]
      const topics = await coursesService.listTopics(courseId)
      this.topicsByCourse[courseId] = topics
      return topics
    },
    async getExercises(topicId: string): Promise<Exercise[]> {
      if (Object.hasOwn(this.exercisesByTopic, topicId)) return this.exercisesByTopic[topicId]
      const exercises = await coursesService.listExercises(topicId)
      this.exercisesByTopic[topicId] = exercises
      return exercises
    },
    async getCatalog(): Promise<CourseCatalogItem[]> {
      if (this.catalog) return this.catalog
      this.catalog = await coursesService.listCourseCatalog()
      return this.catalog
    },
    clear() {
      this.courses = null
      this.catalog = null
      this.topicsByCourse = {}
      this.exercisesByTopic = {}
    },
  },
})
