import React from 'react';
import { createCategory, deleteCategory, updateCategory } from '../../../src/lib/blog';
import type { Category } from '../../../src/types/blog';
import { TermManager } from './TermManager';

export const CategoryManager: React.FC<{ categories: Category[]; loading: boolean }> = ({ categories, loading }) => (
  <TermManager
    noun="category"
    items={categories}
    loading={loading}
    withDescription
    create={createCategory}
    update={updateCategory}
    remove={deleteCategory}
  />
);
