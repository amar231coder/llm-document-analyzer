// backend/controllers/analysisController.js
const axios = require('axios');
const pdf = require('pdf-parse');
const Document = require('../models/documentModel');

// The main controller for analyzing the document
const analyzeDocument = async (req, res) => {
    if (!req.file) {
        return res.status(400).json({ error: 'No file uploaded.' });
    }

    try {
        // 1. Extract text from the PDF buffer
        const data = await pdf(req.file.buffer);
        const extractedText = data.text;

        // 2. Call the LLM for analysis
        const analysisResult = await analyzeWithLLM(extractedText);

        // Determine status based on missing fields
        const status = (analysisResult.missingFields && analysisResult.missingFields.length > 0)
            ? 'Missing Critical Information'
            : 'All Critical Fields Present';

        // 3. Save the results to the database
        const document = new Document({
            fileName: req.file.originalname,
            documentType: analysisResult.documentType,
            status: status,
            missingFields: analysisResult.missingFields,
            recommendations: analysisResult.recommendations,
            extractedText: extractedText
        });
        await document.save();
        
        // 4. Send the analysis back to the client
        res.status(200).json(document);

    } catch (error) {
        console.error('Error during document analysis:', error);
        res.status(500).json({ error: 'Failed to analyze document.', details: error.message });
    }
};

// Helper function to interact with the Gemini API
async function analyzeWithLLM(text) {
    const apiKey = process.env.GEMINI_API_KEY; 
    const apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-05-20:generateContent?key=${apiKey}`;

    const systemPrompt = `You are an expert document analyzer. Your task is to classify a document and identify missing fields based on predefined requirements.
    You must respond ONLY with a single, valid JSON object and nothing else.
    
    The required fields are:
    - For a "Contract": party_1, party_2, signature, date, payment_terms
    - For an "Invoice": invoice_number, amount, due_date, tax, bill_to, bill_from

    Analyze the document text and determine its type. Then, list the required fields for that type that are missing from the text.
    If the document is not a contract or invoice, classify it as "Other" and provide an empty list for missing fields.
    Provide a one-sentence recommendation based on the findings.
    
    Example response for an incomplete invoice:
    {
      "documentType": "Invoice",
      "missingFields": ["due_date", "tax"],
      "recommendations": "The document is missing a due date and tax information, which should be added for clarity and compliance."
    }`;
    
    const userPrompt = `Analyze the following document text and provide your analysis in the specified JSON format:\n\n---\n${text}\n---`;

    const payload = {
        contents: [{ parts: [{ text: userPrompt }] }],
        systemInstruction: { parts: [{ text: systemPrompt }] },
    };

    const response = await axios.post(apiUrl, payload);
    const candidate = response.data.candidates?.[0];

    if (candidate && candidate.content?.parts?.[0]?.text) {
        const jsonString = candidate.content.parts[0].text.trim().replace(/^```json|```$/g, '');
        return JSON.parse(jsonString);
    } else {
        throw new Error("Invalid response structure from LLM API.");
    }
}

module.exports = { analyzeDocument };
