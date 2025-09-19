// backend/routes/analysisRoutes.js
const express = require('express');
const multer = require('multer');
const { analyzeDocument } = require('../controllers/analysisController');

const router = express.Router();

// Configure multer for file uploads (storing in memory)
const storage = multer.memoryStorage();
const upload = multer({ storage: storage });

// POST /api/analyze - accepts a single file with the field name 'document'
router.post('/', upload.single('document'), analyzeDocument);

module.exports = router;
