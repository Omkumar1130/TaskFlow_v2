-- Migration 010: Expand avatar_url to MEDIUMTEXT to support custom image data URLs and high-res avatars
ALTER TABLE users MODIFY COLUMN avatar_url MEDIUMTEXT NULL;
