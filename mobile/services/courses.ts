import { API_ENDPOINTS } from '@/constants/api';
import { apiClient } from './client';

export const coursesService = {
  list: async (params?: any): Promise<any> => {
    return apiClient.get(API_ENDPOINTS.COURSES.LIST, params);
  },
  get: async (id: string): Promise<any> => {
    return apiClient.get(API_ENDPOINTS.COURSES.GET(id));
  },
  create: async (data: any): Promise<any> => {
    return apiClient.post(API_ENDPOINTS.COURSES.CREATE, data);
  },
  update: async (id: string, data: any): Promise<any> => {
    return apiClient.put(API_ENDPOINTS.COURSES.UPDATE(id), data);
  },
  partialUpdate: async (id: string, data: any): Promise<any> => {
    return apiClient.patch(API_ENDPOINTS.COURSES.UPDATE(id), data);
  },
  delete: async (id: string): Promise<any> => {
    return apiClient.delete(API_ENDPOINTS.COURSES.DELETE(id));
  },
  getAvailable: async (): Promise<any> => {
    return apiClient.get(API_ENDPOINTS.COURSES.AVAILABLE);
  },
  getEnrolledStudents: async (courseId: string): Promise<any> => {
    return apiClient.get(API_ENDPOINTS.COURSES.ENROLLED_STUDENTS(courseId));
  },
  getMyCourses: async (): Promise<any> => {
    return apiClient.get(API_ENDPOINTS.COURSES.LIST, { enrolled: true });
  },
  search: async (code: string): Promise<any> => {
    return apiClient.get(API_ENDPOINTS.COURSES.SEARCH, { code });
  },
  addRep: async (courseId: string, studentId: string): Promise<any> => {
    return apiClient.post(`${API_ENDPOINTS.COURSES.GET(courseId)}reps/`, { student_id: studentId });
  },
  removeRep: async (courseId: string, studentId: string): Promise<any> => {
    return apiClient.delete(`${API_ENDPOINTS.COURSES.GET(courseId)}reps/?student_id=${studentId}`);
  },
  getMemberships: async (courseId: string): Promise<any> => {
    return apiClient.get(`${API_ENDPOINTS.COURSES.GET(courseId)}memberships/`);
  },
  register: async (courseId: string): Promise<any> => {
    return apiClient.post(API_ENDPOINTS.COURSES.REGISTER(courseId));
  },
  drop: async (courseId: string): Promise<any> => {
    return apiClient.post(API_ENDPOINTS.COURSES.DROP(courseId));
  },
};
