'use client';
import { useEffect } from 'react';

export default function Boot() {
  useEffect(() => { import('./ui').then(m => m.start()); }, []);
  return null;
}
