import React from 'react';
import Project from '../Project/Project';

// PM Projects page – reuses the full-featured Project component.
// The Project component already supports create, read, update, delete,
// filtering, sorting, pagination, audit logs and PDF export.
export default function PMProjects() {
  return (
    <div>
      <Project />
    </div>
  );
}
