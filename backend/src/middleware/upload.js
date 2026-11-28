import multer from 'multer';

// files are kept in memory then saved in the database (max 3 files, 4 MB each)
export const uploadFiles = multer({ storage: multer.memoryStorage(), limits: { fileSize: 4 * 1024 * 1024, files: 3 } }).array('files', 3);
export const uploadBackup = multer({ storage: multer.memoryStorage(), limits: { fileSize: 80 * 1024 * 1024 } }).single('file');
