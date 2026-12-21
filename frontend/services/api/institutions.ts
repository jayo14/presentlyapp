import apiClient from './client';
import { Institution, College, Department } from '../../types';

export const getAllPages = async <T>(url: string, params: Record<string, number> = {}): Promise<T[]> => {
  const items: T[] = [];
  for (let page = 1; ; page += 1) {
    const { data } = await apiClient.get(url, { params: { ...params, page } });
    if (Array.isArray(data)) return data;
    items.push(...data.results);
    if (!data.next) return items;
  }
};

export const institutionsApi = {
  // Institution methods
  getAllInstitutions: (): Promise<Institution[]> => getAllPages<Institution>('/institutions/'),
  createInstitution: async (data: Omit<Institution, 'id'>): Promise<Institution> => {
    const response = await apiClient.post('/institutions/', data);
    return response.data;
  },
  updateInstitution: async (id: number, data: Partial<Institution>): Promise<Institution> => {
    const response = await apiClient.patch(`/institutions/${id}/`, data);
    return response.data;
  },
  deleteInstitution: async (id: number): Promise<void> => {
    await apiClient.delete(`/institutions/${id}/`);
  },
  getInstitutionById: async (id: number): Promise<Institution> => {
    const response = await apiClient.get(`/institutions/${id}/`);
    return response.data;
  },

  // College methods
  getCollegesByInstitution: (institutionId: number): Promise<College[]> =>
    getAllPages<College>('/colleges/', { institution: institutionId }),
  createCollege: async (data: Omit<College, 'id'>): Promise<College> => {
    const response = await apiClient.post('/colleges/', data);
    return response.data;
  },
  updateCollege: async (id: number, data: Partial<College>): Promise<College> => {
    const response = await apiClient.patch(`/colleges/${id}/`, data);
    return response.data;
  },
  deleteCollege: async (id: number): Promise<void> => {
    await apiClient.delete(`/colleges/${id}/`);
  },
  getCollegeById: async (id: number): Promise<College> => {
    const response = await apiClient.get(`/colleges/${id}/`);
    return response.data;
  },

  // Department methods
  getDepartmentsByCollege: (collegeId: number): Promise<Department[]> =>
    getAllPages<Department>('/departments/', { college: collegeId }),
  getDepartmentsByInstitution: (institutionId: number): Promise<Department[]> =>
    getAllPages<Department>('/departments/', { institution: institutionId }),
  getDepartmentsByFilter: (filters: { institution?: number; college?: number }): Promise<Department[]> =>
    getAllPages<Department>('/departments/', filters as Record<string, number>),
  getAllDepartments: (): Promise<Department[]> => getAllPages<Department>('/departments/'),
  getDepartmentById: async (id: number): Promise<Department> => {
    const response = await apiClient.get(`/departments/${id}/`);
    return response.data;
  },
  createDepartment: async (data: Omit<Department, 'id'>): Promise<Department> => {
    const response = await apiClient.post('/departments/', data);
    return response.data;
  },
  updateDepartment: async (id: number, data: Partial<Department>): Promise<Department> => {
    const response = await apiClient.patch(`/departments/${id}/`, data);
    return response.data;
  },
  deleteDepartment: async (id: number): Promise<void> => {
    await apiClient.delete(`/departments/${id}/`);
  },
};