// backend/models/documentModel.js
const mongoose = require('mongoose');

const Schema = mongoose.Schema;

const documentSchema = new Schema({
    fileName: {
        type: String,
        required: true
    },
    documentType: {
        type: String,
        required: true
    },
    status: {
        type: String,
        required: true
    },
    missingFields: {
        type: [String],
        default: []
    },
    recommendations: {
        type: String,
        required: true
    },
    extractedText: {
        type: String,
        required: true
    }
}, { timestamps: true });

module.exports = mongoose.model('Document', documentSchema);
