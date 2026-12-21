import React from 'react';
import { createTag, deleteTag, updateTag } from '../../../src/lib/blog';
import type { Tag } from '../../../src/types/blog';
import { TermManager } from './TermManager';

export const TagManager: React.FC<{ tags: Tag[]; loading: boolean }> = ({ tags, loading }) => (
  <TermManager noun="tag" items={tags} loading={loading} create={createTag} update={updateTag} remove={deleteTag} />
);
