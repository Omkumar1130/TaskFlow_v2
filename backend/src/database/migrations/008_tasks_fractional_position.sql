-- Migration 008: Change tasks.position to DOUBLE for fractional indexing

ALTER TABLE tasks
  MODIFY COLUMN position DOUBLE NOT NULL DEFAULT 0;
